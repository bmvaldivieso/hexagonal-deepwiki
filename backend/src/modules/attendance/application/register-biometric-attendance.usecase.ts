import { Injectable, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { FirebaseUserRepository } from '../../user/infrastructure/repositories/user.repository.firebase';
import { FirebaseAttendanceRepository } from '../infrastructure/repositories/attendance.repository.firebase';
import { FirebaseCompanyRepository } from '../../user/infrastructure/repositories/company.repository.firebase';
import moment from 'moment-timezone';

@Injectable()
export class RegisterBiometricAttendanceUseCase {
    private readonly logger = new Logger(RegisterBiometricAttendanceUseCase.name);

    constructor(
        private readonly userRepo: FirebaseUserRepository,
        private readonly attendanceRepo: FirebaseAttendanceRepository,
        private readonly companyRepo: FirebaseCompanyRepository,
    ) { }

    async execute(companyId: string, employeeId: string) {
        this.logger.log(`DEBUG: --- Iniciando Registro Biométrico (Huella) ---`);
        this.logger.debug(`DEBUG: Datos recibidos -> EmployeeId: ${employeeId}, CompanyId: ${companyId}`);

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

        // 3. Validar registros previos del día
        const today = moment().tz('America/Guayaquil').format('YYYY-MM-DD');
        this.logger.log(`DEBUG: [DB] Consultando registros previos para la fecha: ${today}`);
        const todayRecords = await this.attendanceRepo.getRecordsByDate(companyId, employeeId, today);
        this.logger.debug(`DEBUG: [DB] Registros encontrados hoy: ${todayRecords.length}`);

        let tipoRegistro: 'entrada' | 'salida';
        const hasEntry = todayRecords.some(r => r.tipo === 'entrada');
        const hasExit = todayRecords.some(r => r.tipo === 'salida');

        if (!hasEntry) {
            tipoRegistro = 'entrada';
        } else if (!hasExit) {
            tipoRegistro = 'salida';
        } else {
            this.logger.warn(`DEBUG: [Validación] El usuario ya tiene entrada y salida el día ${today}`);
            throw new ForbiddenException(`Ya existen registros de entrada y salida para el ${today}`);
        }

        this.logger.log(`DEBUG: [Lógica] Determinado como: ${tipoRegistro}`);

        // 4. Preparar objeto final
        const now = moment().tz('America/Guayaquil');
        const nuevoRegistro = {
            fecha: today,
            hora: now.format('HH:mm:ss'),
            tipo: tipoRegistro,
            latitud: defaultLat,
            longitud: defaultLng,
            dentroDelRango: true,
            estado: 'válido-biometrico',
            origen: 'huella',
            deviceInfo: 'App-Biometrico',
            branchId: branchId
        };

        this.logger.log(`DEBUG: [DB] Guardando nuevo registro biométrico en Firestore...`);
        await this.attendanceRepo.create(companyId, employeeId, nuevoRegistro);

        this.logger.log(`DEBUG: --- Registro Biométrico completado con éxito ---`);

        return {
            ...nuevoRegistro,
            message: `Registro biométrico de ${tipoRegistro} exitoso`,
            statusCode: 201,
        };
    }
}
