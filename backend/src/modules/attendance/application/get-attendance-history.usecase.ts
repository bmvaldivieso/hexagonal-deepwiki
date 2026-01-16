import { Injectable } from '@nestjs/common';
import { FirebaseAttendanceRepository } from '../infrastructure/repositories/attendance.repository.firebase';

@Injectable()
export class GetAttendanceHistoryUseCase {
    constructor(private readonly attendanceRepo: FirebaseAttendanceRepository) {}

    async execute(companyId: string, employeeId: string) {
        // Llamamos al repo
        const records = await this.attendanceRepo.findAllByEmployee(companyId, employeeId);
        
        // Aquí podrías agruparlos si quisieras, pero es mejor devolver la lista cruda
        // y que el Frontend (Flutter) decida cómo mostrarlo visualmente.
        return records;
    }
}