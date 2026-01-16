import { IsString, IsEmail, MinLength, IsDate, IsOptional, IsNumber, Min, Max, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

// Interface para metadata del avatar (importar desde update-user.dto)
export interface AvatarMetadata {
  fileName: string;
  contentType: string;
  size: number;
  uploadedAt: string;
  filePath: string;
}

export class RegisterDto {
  @IsString() nombre!: string;   // Cambiado de nombres -> nombre
  @IsString() apellido!: string; // Cambiado de apellidos -> apellido
  @IsString() cedula!: string;
  @IsEmail() correo!: string;
  @IsString() telefono!: string;
  @IsString() genero!: string;
  @IsDate() fechaNacimiento!: string;
  @IsString() usuario!: string;
  @MinLength(6) contrasena!: string;
  @IsString() ruc!: string;
  @IsString() sucursal!: string;
  direccion?: string;
  
  // Campos para listausers
  @IsOptional()
  @IsString()
  estadoRegistro?: string;

  @IsOptional()
  @IsString()
  empresaId?: string;

  @IsOptional()
  @IsString()
  branchId?: string;

  @IsOptional()
  @IsString()
  managerId?: string;

  // Campos para manejo de imagen (reemplazar fotoPerfilBase64)
  @IsOptional()
  @IsString()
  avatar?: string; // URL después de subida

  @IsOptional()
  @IsObject()
  avatarMeta?: AvatarMetadata; // Metadata de la imagen subida

  // Campo temporal para compatibilidad con auth.controller.ts
  @IsOptional()
  @IsString()
  fotoPerfilBase64?: string; // Campo obsoleto para compatibilidad

  @IsOptional()
  mimeType?: string; // Mantener compatibilidad
  
  @IsOptional()
  @IsString()
  uid?: string; // Ahora es opcional porque el backend puede crearlo
  
  nombreEmpresa?: string;

  @IsNumber()
  @Min(-90) @Max(90)
  @Type(() => Number) // Esto fuerza la conversión a número al recibir el dato
  latitud!: number;

  @IsNumber()
  @Min(-180) @Max(180)
  @Type(() => Number) // Esto fuerza la conversión a número al recibir el dato
  longitud!: number;

  @IsOptional()
  @IsString()
  cargo?: string;
}
