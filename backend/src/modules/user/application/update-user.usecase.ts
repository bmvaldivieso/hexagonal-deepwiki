import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { FirebaseUserRepository } from '../infrastructure/repositories/user.repository.firebase';
import { UpdateUserDto, AvatarMetadata } from './dto/update-user.dto';
import * as admin from 'firebase-admin';
import moment from 'moment-timezone';

@Injectable()
export class UpdateUserUseCase {
  private readonly logger = new Logger(UpdateUserUseCase.name);

  constructor(
    private readonly userRepo: FirebaseUserRepository
  ) { }

  async execute(companyId: string, uid: string, dto: UpdateUserDto, file?: Express.Multer.File) {
    this.logger.log(`[UpdateUser] Iniciando actualización para usuario: ${uid}`);

    this.logger.debug(`[DEBUG] companyId: ${companyId}`);
    this.logger.debug(`[DEBUG] uid: ${uid}`);
    this.logger.debug(`[DEBUG] file recibido: ${file ? 'SI' : 'NO'}`);
    this.logger.debug(`[DEBUG] DTO crudo: ${JSON.stringify(dto)}`);

    // Obtener usuario actual para verificar si tiene avatar previo
    const currentUser = await this.userRepo.findById(uid);

    this.logger.debug(`[DEBUG] Usuario actual en Firebase: ${JSON.stringify(currentUser)}`);

    if (!currentUser) {
      throw new BadRequestException('Usuario no encontrado');
    }

    let avatarUrl: string | undefined;
    let avatarMeta: AvatarMetadata | undefined;

    // Manejo de subida de imagen
    if (file) {
      this.logger.log(`[UpdateUser] Procesando nueva imagen de perfil: ${file.originalname}`);

      this.logger.debug(`[DEBUG] mimetype: ${file.mimetype}`);
      this.logger.debug(`[DEBUG] size: ${file.size}`);

      // Validar que sea una imagen
      const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimeTypes.includes(file.mimetype)) {
        throw new BadRequestException('El archivo debe ser una imagen válida (JPEG, PNG, GIF, WebP)');
      }

      // Validar tamaño (máximo 5MB)
      const maxSizeInBytes = 5 * 1024 * 1024;
      if (file.size > maxSizeInBytes) {
        throw new BadRequestException('El tamaño de la imagen no puede superar los 5MB');
      }

      try {
        const bucket = admin.storage().bucket();
        const fileName = `profile_${Date.now()}.jpg`;
        const filePath = `users/${uid}/${fileName}`;
        const fileUpload = bucket.file(filePath);

        this.logger.debug(`[DEBUG] Subiendo archivo a: ${filePath}`);

        await fileUpload.save(file.buffer, {
          metadata: {
            contentType: file.mimetype
          },
        });

        this.logger.log(`[UpdateUser] Archivo guardado en Storage: ${filePath}`);

        const [url] = await fileUpload.getSignedUrl({
          action: 'read',
          expires: '01-01-2035',
        });

        avatarUrl = url;

        avatarMeta = {
          fileName: fileName,
          contentType: file.mimetype,
          size: file.size,
          uploadedAt: moment().tz('America/Guayaquil').toISOString(),
          filePath: filePath,
        };

        this.logger.debug(`[DEBUG] avatarUrl generado: ${avatarUrl}`);
        this.logger.debug(`[DEBUG] avatarMeta: ${JSON.stringify(avatarMeta)}`);

        // Eliminar imagen anterior si existe
        if (currentUser.avatar && currentUser.avatarMeta?.filePath) {
          try {
            this.logger.debug(`[DEBUG] Eliminando avatar anterior: ${currentUser.avatarMeta.filePath}`);
            const oldFile = bucket.file(currentUser.avatarMeta.filePath);
            await oldFile.delete();
            this.logger.log(`[UpdateUser] Imagen anterior eliminada: ${currentUser.avatarMeta.filePath}`);
          } catch (error: any) {
            this.logger.warn(`[UpdateUser] No se pudo eliminar la imagen anterior: ${error.message}`);
          }
        }
      } catch (error: any) {
        this.logger.error(`[UpdateUser] Error al subir imagen: ${error.message}`);
        throw new BadRequestException(`Error al procesar la imagen: ${error.message}`);
      }
    }

    // Preparar datos para actualización
    const updateData: any = {
      ...dto,
    };

    // PRINT DEBUG
    this.logger.debug(`[DEBUG] Datos del DTO recibidos: ${JSON.stringify(dto)}`);

    if (avatarUrl && avatarMeta) {
      updateData.avatar = avatarUrl;
      updateData.avatarMeta = avatarMeta;
    }

    // PRINT DEBUG
    this.logger.debug(`[DEBUG] Objeto antes de limpiar campos: ${JSON.stringify(updateData)}`);

    // Eliminar campos que no deben actualizarse directamente
    delete updateData.uid;
    delete updateData.contrasena;
    delete updateData.correo;
    delete updateData.cedula;

    this.logger.debug(`[DEBUG] Objeto después de limpiar campos: ${JSON.stringify(updateData)}`);

    // Agregar timestamp de actualización
    updateData.updatedAt = new Date();

    this.logger.debug(`[DEBUG] Objeto final a enviar a Firebase: ${JSON.stringify(updateData)}`);

    // Actualizar usuario
    const result = await this.userRepo.update(companyId, uid, updateData);

    this.logger.log(`[UpdateUser] Usuario actualizado exitosamente: ${uid}`);
    this.logger.debug(`[DEBUG] Resultado update Firebase: ${JSON.stringify(result)}`);

    return {
      ...result,
      message: 'Perfil actualizado exitosamente',
      avatarUpdated: !!file,
    };
  }
}
