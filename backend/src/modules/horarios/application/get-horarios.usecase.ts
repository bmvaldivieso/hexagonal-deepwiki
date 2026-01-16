import { Injectable } from '@nestjs/common';
import { HorariosRepository } from '../infrastructure/repositories/horarios.repository.firebase';

@Injectable()
export class GetHorariosUseCase {
  constructor(private readonly repo: HorariosRepository) {}

  async execute(companyId: string, employeeId: string) {
    const [jornada, asistencias] = await Promise.all([
      this.repo.getJornadaActiva(companyId, employeeId),
      this.repo.getAsistenciasHistorial(companyId, employeeId)
    ]);

    return {
      configuracion: jornada,
      registros: asistencias
    };
  }
}