import { Inject, Injectable } from '@nestjs/common';
import { firestore } from 'firebase-admin';

@Injectable()
export class HorariosRepository {
  constructor(@Inject('FIRESTORE') private readonly firestore: firestore.Firestore) {}

  // Obtener la configuración de la jornada (la que pusiste de ejemplo)
  async getJornadaActiva(companyId: string, employeeId: string) {
    const snap = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('jornadas')
      .where('activa', '==', true)
      .limit(1)
      .get();
    
    return snap.empty ? null : snap.docs[0].data();
  }

  // Obtener historial de asistencias para la lista de abajo
  async getAsistenciasHistorial(companyId: string, employeeId: string) {
    const snap = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('attendance')
      .orderBy('fecha', 'desc')
      .limit(10) // Traemos las últimas 10
      .get();

    return snap.docs.map(doc => doc.data());
  }
}