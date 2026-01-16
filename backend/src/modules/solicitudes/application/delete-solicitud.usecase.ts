import { Injectable } from '@nestjs/common';
import { FirebaseSolicitudRepository } from '../infrastructure/repositories/solicitud.repository.firebase';

@Injectable()
export class DeleteSolicitudUseCase {
  constructor(private readonly repo: FirebaseSolicitudRepository) {}

  async execute(
    companyId: string,
    employeeId: string,
    solicitudId: string
  ) {
    return this.repo.deleteIfPending(companyId, employeeId, solicitudId);
  }
}
