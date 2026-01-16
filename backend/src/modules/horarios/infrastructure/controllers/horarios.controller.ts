import { Controller, Get, Query } from '@nestjs/common';
import { GetHorariosUseCase } from '../../application/get-horarios.usecase';

@Controller('horarios')
export class HorariosController {
  constructor(private readonly getHorariosUseCase: GetHorariosUseCase) {}

  @Get()
  async getHorarios(
    @Query('companyId') companyId: string,
    @Query('employeeId') employeeId: string
  ) {
    return await this.getHorariosUseCase.execute(companyId, employeeId);
  }
}