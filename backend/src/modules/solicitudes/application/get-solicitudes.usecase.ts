import { Injectable } from '@nestjs/common';
import { FirebaseSolicitudRepository } from '../infrastructure/repositories/solicitud.repository.firebase';

@Injectable()
export class GetSolicitudesUseCase {
    constructor(private readonly repo: FirebaseSolicitudRepository) {}

    async execute(companyId: string, employeeId: string) {
        return this.repo.findAll(companyId, employeeId);
    }
}