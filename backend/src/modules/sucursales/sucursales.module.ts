import { Module } from '@nestjs/common';
import { SucursalController } from './infrastructure/controllers/sucursal.controller';
import { GetSucursalesUseCase } from './application/get-sucursales.usecase';
import { FirebaseSucursalRepository } from './infrastructure/repositories/sucursal.repository.firebase';
import { FirebaseModule } from '../../infrastructure/database/firebase.module';

@Module({
  imports: [FirebaseModule],
  controllers: [SucursalController],
  providers: [
    GetSucursalesUseCase,
    FirebaseSucursalRepository,
  ],
})
export class SucursalesModule {}