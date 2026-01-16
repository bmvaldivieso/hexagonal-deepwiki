import { Injectable, BadRequestException } from '@nestjs/common';
import { KpisRepository } from '../infrastructure/repositories/kpis.repository.firebase';
import { RegisterManualKpiDto } from '../infrastructure/dto/manual-kpi.dto';

@Injectable()
export class RegisterManualKpiUseCase {
  constructor(private readonly repo: KpisRepository) {}

  async execute(dto: RegisterManualKpiDto) {
    // Validación de seguridad para que TypeScript sepa que NO son undefined
    if (!dto.companyId || !dto.employeeId) {
      throw new BadRequestException('companyId y employeeId son requeridos');
    }

    const kpiData = {
      tipo: 'manual',
      nombre: dto.nombre,
      kpiBaseId: dto.kpiId,
      //periodo: new Date().toISOString().split('T')[0],
      periodo: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }),
      notaParcial: dto.notaInicialEmpleado,
      notaFinal: null,
      estado: 'pendiente-validacion',
      marcadoPorEmpleado: true,
      //fechaCreacion: new Date().toISOString()
      fechaCreacion: new Date().toLocaleString('es-EC', { timeZone: 'America/Guayaquil' })
    };

    // Al haber validado arriba, TypeScript ya permite pasar los valores
    return await this.repo.saveKpi(dto.companyId, dto.employeeId, kpiData);
  }
}