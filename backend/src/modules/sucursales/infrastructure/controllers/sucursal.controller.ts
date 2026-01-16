import { Controller, Get, Request, UseGuards, Param } from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/guards/jwt-auth.guard'; // Ajustar ruta
import { GetSucursalesUseCase } from '../../application/get-sucursales.usecase';
import { FirebaseSucursalRepository } from '../repositories/sucursal.repository.firebase';

@Controller('sucursales')
export class SucursalController {
  constructor(
    private readonly getAllUseCase: GetSucursalesUseCase,
    private readonly repo: FirebaseSucursalRepository 
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async getAll(@Request() req) {
    const { empresaId } = req.user;
    return await this.getAllUseCase.execute(empresaId);
  }
  
  // Endpoint simple para detalle si se requiere recargar
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getOne(@Request() req, @Param('id') id: string) {
    const { empresaId } = req.user;
    return await this.repo.findById(empresaId, id);
  }
}