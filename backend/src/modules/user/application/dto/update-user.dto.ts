import { PartialType } from '@nestjs/mapped-types';
import { RegisterDto } from './register.dto';
import { IsOptional, IsString, IsObject } from 'class-validator';

// Interface para metadata del avatar
export interface AvatarMetadata {
  fileName: string;
  contentType: string;
  size: number;
  uploadedAt: string;
  filePath: string;
}

// PartialType hace que todos los campos de RegisterDto sean opcionales
export class UpdateUserDto extends PartialType(RegisterDto) {
  // Sobreescribimos para asegurar que no se requieran validaciones estrictas de creación
  // y excluimos explícitamente lo que NO queremos que toquen (aunque PartialType ayuda).
  
  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  apellido?: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsString()
  genero?: string;

  // Campos para manejo de imagen de perfil
  @IsOptional()
  @IsString()
  avatar?: string; // URL de la imagen en Storage

  @IsOptional()
  @IsObject()
  avatarMeta?: AvatarMetadata; // Metadata de la imagen subida

  // Campos que no deben poderse actualizar directamente desde este DTO
  // (se manejan internamente en el use case)
  uid?: never;
  contrasena?: never;
  correo?: never;
  cedula?: never;
  nombres?: never; // Bloquear campo plural
  apellidos?: never; // Bloquear campo plural
}