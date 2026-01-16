import { Inject, Injectable } from '@nestjs/common';
import { firestore } from 'firebase-admin';
import { SucursalDto } from '../../infrastructure/dto/sucursal.dto';

@Injectable()
export class FirebaseSucursalRepository {
  constructor(@Inject('FIRESTORE') private readonly firestore: firestore.Firestore) {}

  async findAll(companyId: string): Promise<SucursalDto[]> {
    const snapshot = await this.firestore
      .collection('companies').doc(companyId)
      .collection('branches')
      .get();

    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...(doc.data() as Omit<SucursalDto, 'id'>) // 👈 casteo seguro
    }));
  }

  async findById(companyId: string, branchId: string): Promise<SucursalDto | null> {
    const doc = await this.firestore
      .collection('companies').doc(companyId)
      .collection('branches').doc(branchId)
      .get();

    if (!doc.exists) return null;
    return {
      id: doc.id,
      ...(doc.data() as Omit<SucursalDto, 'id'>)
    };
  }
}
