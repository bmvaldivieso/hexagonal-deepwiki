import { Injectable } from '@nestjs/common';
import { FirebaseSolicitudRepository } from '../infrastructure/repositories/solicitud.repository.firebase';
import { CreateSolicitudDto } from '../infrastructure/dto/solicitud.dto';

@Injectable()
export class CreateSolicitudUseCase {
    constructor(private readonly repo: FirebaseSolicitudRepository) { }

    async execute(
        companyId: string,
        employeeId: string,
        data: CreateSolicitudDto,
        files?: Express.Multer.File[]
    ) {
        return this.repo.create(companyId, employeeId, data, files);
    }
}