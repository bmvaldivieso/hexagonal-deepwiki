import { Module } from '@nestjs/common';
import { SolicitudesController } from './infrastructure/controllers/solicitudes.controller';
import { GetSolicitudesUseCase } from './application/get-solicitudes.usecase';
import { CreateSolicitudUseCase } from './application/create-solicitud.usecase';
import { DeleteSolicitudUseCase } from './application/delete-solicitud.usecase';
import { FirebaseSolicitudRepository } from './infrastructure/repositories/solicitud.repository.firebase';
import { FirebaseModule } from '../../infrastructure/database/firebase.module';

@Module({
  imports: [FirebaseModule],
  controllers: [SolicitudesController],
  providers: [
    GetSolicitudesUseCase,
    CreateSolicitudUseCase,
    DeleteSolicitudUseCase,
    FirebaseSolicitudRepository,
  ],
})
export class SolicitudesModule {}