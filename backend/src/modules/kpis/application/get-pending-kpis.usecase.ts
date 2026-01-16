import { Injectable } from '@nestjs/common';
import { KpisRepository } from '../infrastructure/repositories/kpis.repository.firebase';

@Injectable()
export class GetPendingKpisUseCase {
  constructor(private readonly repo: KpisRepository) {}

  async execute(companyId: string, employeeId: string) {
    //const today = new Date().toISOString().split('T')[0];
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' });

    // 1. Obtener la lista maestra (Aseguramos el tipado con 'any' o una interfaz)
    const masterChecklist: any[] = await this.repo.getMasterKpis(companyId);

    // 2. Obtener los KPIs que el empleado YA marcó hoy
    const completedKpis = await this.repo.getCompletedManualKpis(companyId, employeeId, today);
    const completedIds = completedKpis.map(k => k.kpiBaseId);

    // 3. Filtrar y mapear con la fecha actual
    return masterChecklist
      .filter(item => !completedIds.includes(item.id))
      .map(item => ({
        id: item.id,
        nombre: item.nombre || 'Sin nombre', 
        categoria: item.categoria || 'General',
        fecha: new Date().toISOString(),
      }));
  }
}