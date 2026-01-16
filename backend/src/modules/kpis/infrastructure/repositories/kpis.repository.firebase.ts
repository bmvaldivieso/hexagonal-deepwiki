import { Inject, Injectable } from '@nestjs/common';
import { firestore } from 'firebase-admin';

@Injectable()
export class KpisRepository {
  constructor(@Inject('FIRESTORE') private readonly firestore: firestore.Firestore) { }

  // Buscar asistencias de HOY (Lectura cruda de la colección attendance)
  async getTodayAttendance(companyId: string, employeeId: string, dateStr: string) {
    const snap = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('attendance')
      .where('fecha', '==', dateStr)
      .get();
    return snap.docs.map(doc => doc.data());
  }

  // Verificar si ya existe el KPI automático
  async getAutomaticKpi(companyId: string, employeeId: string, dateStr: string) {
    const snap = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('kpis')
      .where('tipo', '==', 'automatico')
      .where('periodo', '==', dateStr)
      .limit(1)
      .get();
    return !snap.empty;
  }

  // Obtener KPIs manuales YA completados hoy
  async getCompletedManualKpis(companyId: string, employeeId: string, dateStr: string) {
    const snap = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('kpis')
      .where('tipo', '==', 'manual')
      .where('periodo', '==', dateStr)
      .get();
    return snap.docs.map(doc => doc.data());
  }

  // Guardar KPI
  async saveKpi(companyId: string, employeeId: string, kpiData: any) {
    const ref = this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('kpis')
      .doc(); // Auto-ID

    await ref.set({ ...kpiData, id: ref.id });
    return { id: ref.id, ...kpiData };
  }

  async getMasterKpis(companyId: string) {
    const snap = await this.firestore
      .collection('companies')
      .doc(companyId)
      .collection('config_kpis')
      .get();

    return snap.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  }
}