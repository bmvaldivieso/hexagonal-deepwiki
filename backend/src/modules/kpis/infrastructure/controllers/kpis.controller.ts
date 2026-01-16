import { Controller, Post, Body, Get, Query } from '@nestjs/common';
import { EvaluateAutomaticKpiUseCase } from '../../application/evaluate-automatic-kpi.usecase';
import { RegisterManualKpiUseCase } from '../../application/register-manual-kpi.usecase';
import { GetPendingKpisUseCase } from '../../application/get-pending-kpis.usecase';
import { RegisterManualKpiDto } from '../dto/manual-kpi.dto';
import { GetCompletedKpisUseCase } from '../../application/get-completed-kpis.usecase';

@Controller('kpis')
export class KpisController {
  constructor(
    private readonly evaluateAutoUseCase: EvaluateAutomaticKpiUseCase,
    private readonly registerManualUseCase: RegisterManualKpiUseCase, // 1. Cambiado el nombre aquí
    private readonly getPendingUseCase: GetPendingKpisUseCase,
    private readonly getCompletedUseCase: GetCompletedKpisUseCase
  ) {}

  @Post('evaluate-auto')
  async evaluate(@Body() body: { companyId: string, employeeId: string }) {
    return this.evaluateAutoUseCase.execute(body.companyId, body.employeeId);
  }

  @Post('manual')
  async registerManual(@Body() dto: RegisterManualKpiDto) { 
    // 2. Ahora no choca con el nombre del método
    return await this.registerManualUseCase.execute(dto);
  }

  @Get('pending')
  async getPendingKpis(
    @Query('companyId') companyId: string, 
    @Query('employeeId') employeeId: string
  ) {
    return this.getPendingUseCase.execute(companyId, employeeId);
  }

  @Get('completed')
  async getCompletedKpis(
    @Query('companyId') companyId: string, 
    @Query('employeeId') employeeId: string
  ) {
    return this.getCompletedUseCase.execute(companyId, employeeId);
  }
}