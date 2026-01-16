import { Module } from '@nestjs/common';
import { FirebaseModule } from '../../infrastructure/database/firebase.module';
import { HorariosController } from './infrastructure/controllers/horarios.controller';
import { HorariosRepository } from './infrastructure/repositories/horarios.repository.firebase';
import { GetHorariosUseCase } from './application/get-horarios.usecase';

@Module({
  imports: [
    FirebaseModule, // Importante para inyectar 'FIRESTORE'
  ],
  controllers: [HorariosController],
  providers: [
    // Repositorio
    HorariosRepository,

    // Casos de Uso
    GetHorariosUseCase,
  ],
})
export class HorariosModule {}