import { Module } from '@nestjs/common';
import { KpisController } from './infrastructure/controllers/kpis.controller';
import { KpisRepository } from './infrastructure/repositories/kpis.repository.firebase';
import { EvaluateAutomaticKpiUseCase } from './application/evaluate-automatic-kpi.usecase';
import { RegisterManualKpiUseCase } from './application/register-manual-kpi.usecase';
import { GetPendingKpisUseCase } from './application/get-pending-kpis.usecase';
import { FirebaseModule } from '../../infrastructure/database/firebase.module'; 
import { GetCompletedKpisUseCase } from './application/get-completed-kpis.usecase';

@Module({
  imports: [
    FirebaseModule, // Importante para inyectar 'FIRESTORE'
  ],
  controllers: [KpisController],
  providers: [
    // Repositorio
    KpisRepository,

    // Casos de Uso
    EvaluateAutomaticKpiUseCase,
    RegisterManualKpiUseCase,
    GetPendingKpisUseCase, 
    GetCompletedKpisUseCase,
  ],
})
export class KpisModule {}