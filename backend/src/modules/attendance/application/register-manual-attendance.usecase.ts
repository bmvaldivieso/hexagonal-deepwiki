import { Injectable, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { FirebaseUserRepository } from '../../user/infrastructure/repositories/user.repository.firebase';
import { FirebaseAttendanceRepository } from '../infrastructure/repositories/attendance.repository.firebase';
import { FirebaseCompanyRepository } from '../../user/infrastructure/repositories/company.repository.firebase';
import moment from 'moment-timezone';
import * as admin from 'firebase-admin';

@Injectable()
export class RegisterManualAttendanceUseCase {
    private readonly logger = new Logger(RegisterManualAttendanceUseCase.name);

    constructor(
        private readonly userRepo: FirebaseUserRepository,
        private readonly attendanceRepo: FirebaseAttendanceRepository,
        private readonly companyRepo: FirebaseCompanyRepository,
    ) { }

    async execute(companyId: string, employeeId: string, fecha: string, motivo: string, file?: Express.Multer.File) {
        this.logger.log(`DEBUG: --- Iniciando Registro Manual (Opción A: Coordenadas de Sucursal) ---`);
        this.logger.debug(`DEBUG: Datos recibidos -> EmployeeId: ${employeeId}, Fecha Seleccionada: ${fecha}, Motivo: ${motivo}`);

        // 1. Validar empleado y obtener su branchId
        this.logger.log(`DEBUG: [DB] Validando existencia del empleado...`);
        const employee = await this.userRepo.findById(employeeId);
        if (!employee) {
            this.logger.error(`DEBUG: [Error] Empleado ${employeeId} no encontrado`);
            throw new BadRequestException('Empleado no encontrado');
        }
        
        const branchId = employee.branchId;
        if (!branchId) {
            this.logger.error(`DEBUG: [Error] El empleado no tiene una sucursal asignada`);
            throw new BadRequestException('El empleado no tiene una sucursal asignada para obtener coordenadas por defecto');
        }

        // 2. Obtener coordenadas de la sucursal asignada
        let defaultLat = 0.0;
        let defaultLng = 0.0;

        try {
            this.logger.log(`DEBUG: [DB] Buscando coordenadas de la sucursal: ${branchId}`);
            const branch = await this.companyRepo.getBranchById(companyId, branchId);
            
            if (branch && branch.latitud !== undefined) {
                defaultLat = branch.latitud;
                defaultLng = branch.longitud;
                this.logger.debug(`DEBUG: Ubicación de sucursal encontrada: ${defaultLat}, ${defaultLng}`);
            } else {
                this.logger.warn(`DEBUG: [Validación] Sucursal no encontrada o sin coordenadas. Usando 0.0 por defecto.`);
            }
        } catch (error) {
            this.logger.error(`DEBUG: [Error DB] Error al consultar sucursal: ${error}`);
        }

        // 3. Manejo de Imagen (Firebase Storage)
        let imageUrl: string | null = null;
        if (file) {
            try {
                this.logger.log(`DEBUG: [Storage] Preparando subida de: ${file.originalname}`);
                const bucket = admin.storage().bucket(); 
                const fileName = `attendance-photos/${employeeId}_${Date.now()}.jpg`;
                const fileUpload = bucket.file(fileName);

                await fileUpload.save(file.buffer, { 
                    metadata: { contentType: file.mimetype } 
                });

                this.logger.log(`DEBUG: [Storage] Archivo guardado en bucket.`);

                const [url] = await fileUpload.getSignedUrl({ 
                    action: 'read', 
                    expires: '01-01-2035' 
                });
                imageUrl = url;
                this.logger.debug(`DEBUG: [Storage] URL firmada obtenida correctamente.`);
            } catch (error: any) {
                this.logger.error(`DEBUG: [Storage Error] Detalle: ${error.message}`);
                throw new BadRequestException('Error al procesar la imagen en el servidor de almacenamiento');
            }
        } else {
            this.logger.warn(`DEBUG: [Storage] No se recibió ningún archivo de imagen.`);
        }

        // 4. Lógica de Entrada/Salida
        this.logger.log(`DEBUG: [DB] Consultando registros previos para la fecha: ${fecha}`);
        const records = await this.attendanceRepo.getRecordsByDate(companyId, employeeId, fecha);
        this.logger.debug(`DEBUG: [DB] Registros encontrados en esa fecha: ${records.length}`);

        let tipoRegistro: 'entrada' | 'salida';
        const hasEntry = records.some(r => r.tipo === 'entrada');
        const hasExit = records.some(r => r.tipo === 'salida');

        if (!hasEntry) {
            tipoRegistro = 'entrada';
        } else if (!hasExit) {
            tipoRegistro = 'salida';
        } else {
            this.logger.warn(`DEBUG: [Validación] El usuario ya tiene entrada y salida el día ${fecha}`);
            throw new ForbiddenException(`Ya existen registros de entrada y salida para el ${fecha}`);
        }

        this.logger.log(`DEBUG: [Lógica] Determinado como: ${tipoRegistro}`);

        // 5. Preparar objeto final
        const now = moment().tz('America/Guayaquil');
        const nuevoRegistro = {
            fecha: fecha,
            hora: now.format('HH:mm:ss'),
            tipo: tipoRegistro,
            latitud: defaultLat,
            longitud: defaultLng,
            dentroDelRango: true, 
            estado: 'manual-pendiente',
            origen: 'manual',
            motivoManual: motivo,
            evidenciaUrl: imageUrl,
            deviceInfo: 'App-Manual',
            branchId: branchId
        };

        this.logger.log(`DEBUG: [DB] Guardando nuevo registro en Firestore...`);
        await this.attendanceRepo.create(companyId, employeeId, nuevoRegistro);
        
        this.logger.log(`DEBUG: --- Registro Manual completado con éxito ---`);

        return {
            ...nuevoRegistro,
            message: `Registro manual de ${tipoRegistro} exitoso`,
            statusCode: 201,
        };
    }
}