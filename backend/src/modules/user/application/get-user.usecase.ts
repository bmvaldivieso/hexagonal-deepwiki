import { Injectable, NotFoundException } from '@nestjs/common';
import { FirebaseUserRepository } from '../infrastructure/repositories/user.repository.firebase';

import { FirebaseCompanyRepository } from '../infrastructure/repositories/company.repository.firebase';

@Injectable()
export class GetUserUseCase {
  constructor(private readonly userRepo: FirebaseUserRepository,
              private readonly companyRepo: FirebaseCompanyRepository
  ) {}

  async execute(uid: string) {
    // 1. Obtener datos del empleado (UNA sola llamada)
    const employee: any = await this.userRepo.findById(uid); 

    // 2. Control de error con la excepción correcta de NestJS
    if (!employee) {
      throw new NotFoundException('Usuario no encontrado'); 
    }
    
    // 3. Lógica de enriquecimiento
    let branchName: string | null = 'Sin asignar';
    const companyId = employee.empresaId || employee.companyId; 

    if (employee.branchId && companyId) {
      const branch = await this.companyRepo.getBranchById(companyId, employee.branchId);
      branchName = branch?.nombre || 'Sucursal no encontrada';
    }

    // 4. Desestructuración para eliminar el hash (usando SOLO 'employee')
    const { passwordHash, ...userWithoutPass } = employee;

    // 5. Devolver el objeto enriquecido
    return {
      // Mantiene todos los campos originales para otras pantallas
      ...userWithoutPass, 
      // Añade el campo necesario para Registro Manual
      branchName: branchName, 
    };
  }
}
