import { Inject, Injectable } from '@nestjs/common';
import { firestore } from 'firebase-admin';
import { NotificacionDto } from '../../infrastructure/dto/notificacion.dto';

@Injectable()
export class FirebaseNotificacionRepository {
  constructor(@Inject('FIRESTORE') private readonly firestore: firestore.Firestore) {}

  async findAll(companyId: string, employeeId: string): Promise<NotificacionDto[]> {
    const snapshot = await this.firestore
      .collection('companies').doc(companyId)
      .collection('employees').doc(employeeId)
      .collection('notificaciones')
      .orderBy('fecha', 'desc') // Ordenar por fecha reciente
      .get();

    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...(doc.data() as Omit<NotificacionDto, 'id'>)
    }));
  }
}