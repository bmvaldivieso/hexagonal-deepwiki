import { Controller, Get, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/guards/jwt-auth.guard'; 
import { GetNotificacionesUseCase } from '../../application/get-notificaciones.usecase';

@Controller('notificaciones')
export class NotificacionesController {
  constructor(
    private readonly getAllUseCase: GetNotificacionesUseCase
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async getAll(@Request() req) {
    const { empresaId, uid } = req.user;

    console.log('🧾 req.user:', req.user);

    return this.getAllUseCase.execute(empresaId, uid);
  }
}
