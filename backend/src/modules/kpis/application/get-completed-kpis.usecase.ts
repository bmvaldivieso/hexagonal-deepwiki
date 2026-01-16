
import { Injectable } from '@nestjs/common';
import { KpisRepository } from '../infrastructure/repositories/kpis.repository.firebase';

@Injectable()
export class GetCompletedKpisUseCase {
  constructor(private readonly repo: KpisRepository) {}

  async execute(companyId: string, employeeId: string) {
    //const today = new Date().toISOString().split('T')[0];
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' });

    console.log(`DEBUG BACKEND: Buscando KPIs para ${employeeId} en periodo: ${today}`);

    // Usamos el método que ya tenías en el repo: getCompletedManualKpis
    const completedKpis = await this.repo.getCompletedManualKpis(companyId, employeeId, today);
    console.log(`DEBUG BACKEND: Encontrados en DB: ${completedKpis.length}`);

    // Mapeamos los datos para que el Frontend los entienda igual que los pendientes
    return completedKpis.map((item: any) => ({
      id: item.kpiBaseId, // Importante: usamos el ID original del KPI
      nombre: item.nombre,
      categoria: 'Completado', // Opcional: podrías buscar la categoría real si es crítico
      fecha: item.fechaCreacion || new Date().toISOString(),
      estado: 'completado'
    }));
  }
}