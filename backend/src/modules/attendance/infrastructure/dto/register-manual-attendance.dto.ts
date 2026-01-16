import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class RegisterManualAttendanceDto {
  @IsString()
  @IsNotEmpty()
  fecha!: string; // Formato YYYY-MM-DD

  @IsString()
  @IsNotEmpty()
  motivo!: string; // La explicación del empleado
}