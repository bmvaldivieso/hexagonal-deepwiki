import { Injectable } from '@nestjs/common';
import { KpisRepository } from '../infrastructure/repositories/kpis.repository.firebase';

@Injectable()
export class EvaluateAutomaticKpiUseCase {
  constructor(private readonly repo: KpisRepository) {}

  async execute(companyId: string, employeeId: string) {
    // const today = new Date().toISOString().split('T')[0];
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' });

    // 1. Si ya existe KPI hoy, no hacer nada
    const exists = await this.repo.getAutomaticKpi(companyId, employeeId, today);
    if (exists) return { message: 'KPI ya evaluado' };

    // 2. Obtener asistencias
    const attendances = await this.repo.getTodayAttendance(companyId, employeeId, today);
    
    const entrada = attendances.find(a => a.tipo === 'entrada');
    const salida = attendances.find(a => a.tipo === 'salida');

    // 3. Regla: Solo evaluar si existen AMBAS marcas
    if (!entrada || !salida) return { message: 'Marcas incompletas, pendiente' };

    // 4. Calcular Nota (Lógica 3.4 del prompt)
    let nota = 0;
    if (entrada.dentroDelRango && salida.dentroDelRango) nota = 10;
    else if (!entrada.dentroDelRango && salida.dentroDelRango) nota = 7; // Atraso
    else if (entrada.dentroDelRango && !salida.dentroDelRango) nota = 7; // Salida anticipada
    else nota = 5; // Ambos mal

    // 5. Guardar
    const kpiData = {
      tipo: 'automatico',
      nombre: 'Asistencia Diaria',
      periodo: today,
      notaFinal: nota,
      fechaCreacion: new Date().toISOString(),
      estado: 'completado',
      origen: 'automatico'
    };

    return await this.repo.saveKpi(companyId, employeeId, kpiData);
  }
}