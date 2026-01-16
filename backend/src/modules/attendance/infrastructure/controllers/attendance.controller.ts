import { Controller, Post, Body, UseGuards, Request, Get, UseInterceptors, UploadedFile, Param } from '@nestjs/common';
import { RegisterAttendanceUseCase } from '../../application/register-attendance.usecase';
import { RegisterAttendanceDto } from '../dto/register-attendance.dto';
import { JwtAuthGuard } from '../../../../shared/guards/jwt-auth.guard';
import { GetAttendanceHistoryUseCase } from '../../application/get-attendance-history.usecase';

import { RegisterManualAttendanceUseCase } from '../../application/register-manual-attendance.usecase';
import { RegisterManualAttendanceDto } from '../dto/register-manual-attendance.dto';

import { FileInterceptor } from '@nestjs/platform-express';

import { RegisterBiometricAttendanceUseCase } from '../../application/register-biometric-attendance.usecase';
import { RegisterBiometricAttendanceDto } from '../dto/register-biometric-attendance.dto';

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly registerUseCase: RegisterAttendanceUseCase,
    private readonly historyUseCase: GetAttendanceHistoryUseCase,
    private readonly manualUseCase: RegisterManualAttendanceUseCase,
    private readonly registerBiometricAttendance: RegisterBiometricAttendanceUseCase,
  ) { }

  // Endpoint para registrar asistencia
  @UseGuards(JwtAuthGuard)
  @Post('register')
  async register(@Request() req, @Body() dto: RegisterAttendanceDto) {
    const { uid, empresaId } = req.user;

    try {
      const result = await this.registerUseCase.execute(
        empresaId,
        uid,
        dto.lat,
        dto.lng
      );

      return {
        success: true,
        tipo: result.tipo,
        hora: result.hora,
        estado: result.estado,
        message: `Registro de ${result.tipo} exitoso`,
      };
    } catch (error: any) {
      // Captura duplicados u otros errores y devuelve JSON controlado
      return {
        success: false,
        statusCode: error.status || 500,
        message: error.message || 'Error inesperado en el registro',
        error: error.name || 'InternalError',
      };
    }
  }


  // Endpoint para obtener el historial de asistencias
  @UseGuards(JwtAuthGuard)
  @Get('history')
  async getHistory(@Request() req) {
    const { uid, empresaId } = req.user;
    return await this.historyUseCase.execute(empresaId, uid);
  }


  // Endpoint Registro Manual
  @UseGuards(JwtAuthGuard)
  @Post('register-manual')
  @UseInterceptors(FileInterceptor('file'))
  async registerManual(
    @Request() req,
    @Body() dto: RegisterManualAttendanceDto,
    @UploadedFile() file: Express.Multer.File
  ) {
    const { uid, empresaId } = req.user;
    return await this.manualUseCase.execute(empresaId, uid, dto.fecha, dto.motivo, file);
  }

  // Endpoint Registro Biométrico
  @UseGuards(JwtAuthGuard)
  @Post('register-biometric')
  async registerBiometric(
    @Body() dto: { companyId: string; employeeId: string; deviceId?: string }
  ) {
    return this.registerBiometricAttendance.execute(dto.companyId, dto.employeeId);
  }

}