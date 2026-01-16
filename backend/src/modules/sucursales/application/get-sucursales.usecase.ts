import { Injectable } from '@nestjs/common';
import { FirebaseSucursalRepository } from '../infrastructure/repositories/sucursal.repository.firebase';

@Injectable()
export class GetSucursalesUseCase {
    constructor(private readonly repo: FirebaseSucursalRepository) { }

    async execute(companyId: string) {
        const rawData = await this.repo.findAll(companyId);


        return rawData.map(sucursal => ({
            id: sucursal.id,
            nombre: sucursal.nombre || 'Sucursal Sin Nombre',
            direccion: sucursal.direccion || 'Sin dirección registrada',
            latitud: Number(sucursal.latitud) || 0,
            longitud: Number(sucursal.longitud) || 0,
            rangoGeografico: Number(sucursal.rangoGeografico) || 50,
            avatar: sucursal.avatar || '',
            imagenes: sucursal.imagenes || [],
            telefono: sucursal.telefono || 'No disponible',
            encargado: sucursal.encargado || 'No asignado',
            horario: sucursal.horario || 'No asignado'
        }));

    }
}