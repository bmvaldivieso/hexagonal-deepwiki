import { Inject, Injectable, Logger, ConflictException } from '@nestjs/common';
import { firestore } from 'firebase-admin';
import moment from 'moment-timezone';

@Injectable()
export class FirebaseAttendanceRepository {
  private readonly logger = new Logger(FirebaseAttendanceRepository.name);
  constructor(@Inject('FIRESTORE') private readonly firestore: firestore.Firestore) { }

  // Buscar registros de HOY para este empleado
  async getTodayRecords(companyId: string, employeeId: string) {
    const todayStr = moment().tz('America/Guayaquil').format('YYYY-MM-DD');
    this.logger.debug(`Buscando registros de hoy (${todayStr}) para empleado ${employeeId} en compañía ${companyId}`);

    const snapshot = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('attendance')
      .where('fecha', '==', todayStr)
      .get();

    this.logger.debug(`Encontrados ${snapshot.size} registros para hoy`);
    return snapshot.docs.map(doc => doc.data());
  }

  // Guardar el registro (método original mantenido por compatibilidad)
  async create(companyId: string, employeeId: string, data: any) {
    this.logger.log(`Intentando crear registro de asistencia para empleado ${employeeId} en compañía ${companyId} con tipo ${data.tipo}`);
    return await this.createIfNotExists(companyId, employeeId, data);
  }

  // Guardar el registro de manera atómica verificando duplicados
  async createIfNotExists(companyId: string, employeeId: string, data: any) {
    const attendanceRef = this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('attendance');

    return await this.firestore.runTransaction(async (transaction) => {
      this.logger.debug(`Verificando duplicados para fecha ${data.fecha} y tipo ${data.tipo}`);

      // ID determinístico basado en employeeId + fecha + tipo
      const uniqueDocId = `${employeeId}_${data.fecha}_${data.tipo}`;
      const docRef = attendanceRef.doc(uniqueDocId);

      // Verificar si ya existe ese documento
      const existingDoc = await transaction.get(docRef);
      if (existingDoc.exists) {
        this.logger.error(`Duplicado detectado: ya existe un registro de ${data.tipo} para la fecha ${data.fecha}`);
        throw new ConflictException(`Ya existe un registro de ${data.tipo} para esta fecha`);
      }

      // Crear el documento con ese ID único
      transaction.set(docRef, {
        ...data,
        createdAt: firestore.FieldValue.serverTimestamp(),
      });

      this.logger.log(`Registro creado exitosamente con ID ${docRef.id} para tipo ${data.tipo} en fecha ${data.fecha}`);
      return docRef.id;
    });
  }


  // Metodo para buscar todos los registros de un empleado
  async findAllByEmployee(companyId: string, employeeId: string) {
    this.logger.debug(`Buscando todos los registros de asistencia para empleado ${employeeId} en compañía ${companyId}`);

    const snapshot = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('attendance')
      .orderBy('fecha', 'desc')
      .orderBy('hora', 'desc')
      .get();

    if (snapshot.empty) {
      this.logger.warn(`No se encontraron registros para empleado ${employeeId}`);
      return [];
    }

    this.logger.log(`Se encontraron ${snapshot.size} registros para empleado ${employeeId}`);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  // Buscar registros por una fecha ESPECÍFICA (para manual)
  async getRecordsByDate(companyId: string, employeeId: string, dateStr: string) {
    this.logger.debug(`Buscando registros para fecha ${dateStr} del empleado ${employeeId}`);

    const snapshot = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('attendance')
      .where('fecha', '==', dateStr)
      .get();

    this.logger.log(`Se encontraron ${snapshot.size} registros para la fecha ${dateStr}`);
    return snapshot.docs.map(doc => doc.data());
  }

  // Buscar el token de biometria
  /*async getBiometricToken(companyId: string, employeeId: string) {
    this.logger.debug(`Buscando token biométrico para empleado ${employeeId}`);

    const doc = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('huellas').doc('biometria_token')
      .get();

    if (doc.exists) {
      this.logger.log(`Token biométrico encontrado para empleado ${employeeId}`);
      return doc.data();
    } else {
      this.logger.warn(`No se encontró token biométrico para empleado ${employeeId}`);
      return null;
    }
  }*/
}
