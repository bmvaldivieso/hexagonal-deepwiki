import { IsString, IsNotEmpty, IsNumber } from 'class-validator';

export class RegisterManualKpiDto {
  @IsString()
  @IsNotEmpty()
  kpiId?: string;

  @IsString()
  @IsNotEmpty()
  nombre?: string;

  @IsNumber()
  notaInicialEmpleado?: number;

  @IsString()
  @IsNotEmpty()
  companyId?: string;

  @IsString()
  @IsNotEmpty()
  employeeId?: string;
}