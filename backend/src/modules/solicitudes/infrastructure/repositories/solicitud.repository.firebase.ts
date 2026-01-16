import { Inject, Injectable } from '@nestjs/common';
import { firestore } from 'firebase-admin';
import { CreateSolicitudDto, SolicitudDto } from '../dto/solicitud.dto';
import * as admin from 'firebase-admin';

@Injectable()
export class FirebaseSolicitudRepository {
    constructor(@Inject('FIRESTORE') private readonly firestore: firestore.Firestore) { }

    // Obtener todas las solicitudes del empleado
    async findAll(companyId: string, employeeId: string): Promise<SolicitudDto[]> {
        console.log(`[DEBUG] findAll -> companyId: ${companyId}, employeeId: ${employeeId}`);
        try {
            const snapshot = await this.firestore
                .collection('companies').doc(companyId)
                .collection('employees').doc(employeeId)
                .collection('solicitudes')
                .orderBy('fechaCreacion', 'desc')
                .get();

            console.log(`[DEBUG] findAll -> documentos obtenidos: ${snapshot.size}`);

            return snapshot.docs.map(doc => {
                console.log(`[DEBUG] findAll -> procesando docId: ${doc.id}`);
                return {
                    id: doc.id,
                    ...(doc.data() as Omit<SolicitudDto, 'id'>)
                };
            });
        } catch (error) {
            console.error(`[ERROR] findAll -> fallo al obtener solicitudes:`, error);
            throw error;
        }
    }

    // Crear nueva solicitud
    async create(
        companyId: string,
        employeeId: string,
        data: CreateSolicitudDto,
        files?: Express.Multer.File[]
    ): Promise<void> {
        console.log(`[DEBUG] create -> companyId: ${companyId}, employeeId: ${employeeId}, data:`, data);

        try {
            const docRef = this.firestore
                .collection('companies').doc(companyId)
                .collection('employees').doc(employeeId)
                .collection('solicitudes')
                .doc();

            console.log(`[DEBUG] create -> docRef generado con id: ${docRef.id}`);

            const inicio = new Date(data.fechaInicio!);
            const fin = new Date(data.fechaFin!);
            const totalDias =
                Math.ceil((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;

            console.log(`[DEBUG] create -> inicio=${inicio}, fin=${fin}, totalDias=${totalDias}`);

            // 1️⃣ Crear solicitud
            await docRef.set({
                tipoSolicitud: data.tipoSolicitud,
                motivo: data.motivo,
                fechaInicio: inicio,
                fechaFin: fin,
                fechaCreacion: new Date(),
                estado: 'Pendiente',
                totalDias
            });

            console.log(`[DEBUG] create -> solicitud creada correctamente con id: ${docRef.id}`);

            // 2️⃣ Subir adjuntos (si existen)
            if (files && files.length > 0) {
                console.log(`[DEBUG] create -> cantidad de archivos a subir: ${files.length}`);
                const bucket = admin.storage().bucket();

                for (const file of files) {
                    console.log(`[DEBUG] create -> subiendo archivo: ${file.originalname}`);

                    const storagePath =
                        `solicitudes-companias/${companyId}/employees/${employeeId}/solicitudes/${docRef.id}/${Date.now()}_${file.originalname}`;


                    const storageFile = bucket.file(storagePath);

                    try {
                        await storageFile.save(file.buffer, {
                            metadata: { contentType: file.mimetype }
                        });
                        console.log(`[DEBUG] create -> archivo guardado en storage: ${storagePath}`);

                        const [url] = await storageFile.getSignedUrl({
                            action: 'read',
                            expires: '01-01-2035'
                        });
                        console.log(`[DEBUG] create -> URL firmada generada: ${url}`);

                        // 3️⃣ Guardar metadata en subcolección
                        await docRef.collection('adjuntos').add({
                            nombreArchivo: file.originalname,
                            tipo: file.mimetype.includes('pdf') ? 'pdf' : 'imagen',
                            url,
                            storagePath,
                            createdAt: new Date()
                        });
                        console.log(`[DEBUG] create -> metadata guardada en subcolección adjuntos`);
                    } catch (fileError) {
                        console.error(`[ERROR] create -> fallo al subir archivo ${file.originalname}:`, fileError);
                        throw fileError;
                    }
                }
            }
        } catch (error) {
            console.error(`[ERROR] create -> fallo al crear solicitud:`, error);
            throw error;
        }
    }

    // Borrar solicitud solo si está en estado Pendiente con debug logs
    /**
     * Elimina una solicitud solo si su estado es "Pendiente".
     * Primero elimina los adjuntos asociados y luego la solicitud.
     */
    async deleteIfPending(
        companyId: string,
        employeeId: string,
        solicitudId: string
    ): Promise<void> {
        console.log("🔹 Iniciando eliminación de solicitud...");
        console.log(`🔹 companyId: ${companyId}, employeeId: ${employeeId}, solicitudId: ${solicitudId}`);

        const docRef = this.firestore
            .collection('companies').doc(companyId)
            .collection('employees').doc(employeeId)
            .collection('solicitudes')
            .doc(solicitudId);

        const snapshot = await docRef.get();
        console.log("🔹 Snapshot obtenido:", snapshot.exists);

        if (!snapshot.exists) {
            console.error("❌ Solicitud no encontrada");
            throw new Error('Solicitud no encontrada');
        }

        const data = snapshot.data();
        console.log("🔹 Datos de la solicitud:", data);

        if (data?.estado !== 'Pendiente') {
            console.error(`❌ Estado inválido: ${data?.estado}`);
            throw new Error('Solo se pueden eliminar solicitudes en estado Pendiente');
        }

        // 🔥 Borrar adjuntos (Storage + Firestore)
        const adjuntosSnapshot = await docRef.collection('adjuntos').get();
        console.log(`🔹 Adjuntos encontrados: ${adjuntosSnapshot.size}`);

        const bucket = admin.storage().bucket();

        for (const adj of adjuntosSnapshot.docs) {
            console.log(`   ➡️ Eliminando adjunto con ID: ${adj.id}`);
            const adjData = adj.data();

            if (adjData.storagePath) {
                try {
                    await bucket.file(adjData.storagePath).delete();
                    console.log(`   ✅ Archivo eliminado de Storage: ${adjData.storagePath}`);
                } catch (err) {
                    console.error(`   ❌ Error al eliminar archivo de Storage: ${adjData.storagePath}`, err);
                }
            }

            await adj.ref.delete(); // eliminar metadata en Firestore
        }

        // 🔥 Borrar solicitud
        console.log("🔹 Eliminando solicitud principal...");
        await docRef.delete();
        console.log("✅ Solicitud eliminada correctamente");
    }
}
