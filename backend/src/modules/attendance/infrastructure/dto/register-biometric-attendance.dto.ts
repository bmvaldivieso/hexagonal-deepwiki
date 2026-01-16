import { IsString, IsNotEmpty } from 'class-validator';

export class RegisterBiometricAttendanceDto {
  @IsString()
  @IsNotEmpty()
  deviceId!: string; // Identificador único del dispositivo (opcional/seguridad)
}