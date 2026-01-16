import { Module } from '@nestjs/common';
import { NotificacionesController } from './infrastructure/controllers/notificaciones.controller';
import { GetNotificacionesUseCase } from './application/get-notificaciones.usecase';
import { FirebaseNotificacionRepository } from './infrastructure/repositories/notificacion.repository.firebase';
import { FirebaseModule } from '../../infrastructure/database/firebase.module';

@Module({
  imports: [FirebaseModule],
  controllers: [NotificacionesController],
  providers: [
    GetNotificacionesUseCase,
    FirebaseNotificacionRepository,
  ],
})
export class NotificacionesModule {}