import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { FirebaseUserRepository } from '../infrastructure/repositories/user.repository.firebase';
import { RegisterDto, AvatarMetadata } from './dto/register.dto';
import * as admin from 'firebase-admin';
import * as bcrypt from 'bcrypt';
import moment from 'moment-timezone';

@Injectable()
export class CreateUserUseCase {
  private readonly logger = new Logger(CreateUserUseCase.name);

  constructor(private readonly userRepo: FirebaseUserRepository) { }

  // Método para verificar estado en listausers

  async checkListStatus(cedula: string) {
    this.logger.log(`[CreateUser] Verificando estado en listausers: ${cedula}`);

    const listaUser = await this.userRepo.findInListaUsers(cedula);

    if (!listaUser) {
      return { exists: false, status: null };
    }

    // Si existe, buscamos los nombres y coordenadas
    let empresaNombre = '';
    let sucursalInfo: FirebaseFirestore.DocumentData | null = null;


    try {
      // 1. Obtener nombre de la empresa
      const empresaDoc = await admin.firestore().collection('companies').doc(listaUser.empresaId).get();
      if (empresaDoc.exists) {
        empresaNombre = empresaDoc.data()?.nombre || '';
      }

      // 2. Obtener info de la sucursal (nombre y coordenadas)
      const branchDoc = await admin.firestore()
        .collection('companies').doc(listaUser.empresaId)
        .collection('branches').doc(listaUser.branchId).get();

      if (branchDoc.exists) {
        sucursalInfo = branchDoc.data() ?? null;
      }
    } catch (error) {
      this.logger.error("Error al obtener detalles de empresa/sucursal", error);
    }

    return {
      exists: true,
      status: listaUser.estadoRegistro,
      data: {
        ...listaUser,
        empresaNombre: empresaNombre,
        sucursalNombre: sucursalInfo?.nombre || '',
        latitud: sucursalInfo?.latitud || 0,
        longitud: sucursalInfo?.longitud || 0,
      }
    };
  }

  async execute(userData: RegisterDto, file?: Express.Multer.File) {
    // 1. Si el UID no viene de Flutter, genéralo aquí mismo
    // Usamos el método generateId() de tu repositorio si userData.uid es nulo o vacío
    const userId = (userData.uid && userData.uid !== 'null' && userData.uid.length > 0)
      ? userData.uid
      : this.userRepo.generateId();

    this.logger.log(`[CreateUser] Iniciando registro para ID: ${userId} (Cédula: ${userData.cedula})`);
    
    // DEBUG: Ver contraseña recibida del frontend
    this.logger.debug(`[DEBUG] Contraseña recibida del frontend: "${userData.contrasena}"`);
    this.logger.debug(`[DEBUG] Longitud de contraseña: ${userData.contrasena?.length || 0} caracteres`);

    // 1.1 Verificar en listausers
    const listCheck = await this.checkListStatus(userData.cedula);

    if (listCheck.exists && listCheck.status === 'registrado') {
      throw new BadRequestException('Usuario ya está registrado en el sistema');
    }

    // 2. Manejo de subida de imagen
    let avatarUrl: string | undefined;
    let avatarMeta: AvatarMetadata | undefined;

    if (file) {
      this.logger.log(`[CreateUser] Procesando imagen de perfil: ${file.originalname}`);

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
        // Subir imagen a Firebase Storage
        const bucket = admin.storage().bucket();
        const fileName = `profile_${Date.now()}.jpg`;
        // USAMOS EL userId GENERADO PARA LA RUTA
        const filePath = `users/${userId}/${fileName}`;
        const fileUpload = bucket.file(filePath);

        await fileUpload.save(file.buffer, {
          metadata: {
            contentType: file.mimetype
          },
        });

        this.logger.log(`[CreateUser] Archivo guardado en Storage: ${filePath}`);

        // Generar URL firmada
        const [url] = await fileUpload.getSignedUrl({
          action: 'read',
          expires: '01-01-2035',
        });

        avatarUrl = url;

        // Crear metadata
        avatarMeta = {
          fileName: fileName,
          contentType: file.mimetype,
          size: file.size,
          uploadedAt: moment().tz('America/Guayaquil').toISOString(),
          filePath: filePath,
        };

        this.logger.log(`[CreateUser] Imagen subida exitosamente: ${avatarUrl}`);
      } catch (error: any) {
        this.logger.error(`[CreateUser] Error al subir imagen: ${error.message}`);
        throw new BadRequestException(`Error al procesar la imagen: ${error.message}`);
      }
    }

    // 3. Hashear contraseña
    const hashedPassword = await bcrypt.hash(userData.contrasena, 10);

    // 4. Preparar datos para crear usuario
    const newUserData = {
      nombre: userData.nombre,
      apellido: userData.apellido,
      cedula: userData.cedula,
      correo: userData.correo,
      telefono: userData.telefono,
      genero: userData.genero,
      fechaNacimiento: userData.fechaNacimiento ? new Date(userData.fechaNacimiento) : null,
      usuario: userData.usuario,
      passwordHash: hashedPassword,
      ruc: userData.ruc,
      sucursal: userData.sucursal,
      direccion: userData.direccion || '',
      empresaId: userData.empresaId,
      branchId: userData.branchId,
      managerId: userData.managerId,
      // Mapeo de coordenadas
      lat: userData.latitud,
      lng: userData.longitud,
      avatar: avatarUrl,
      avatarMeta: avatarMeta,
      createdAt: new Date(),
      status: 'activo',
      cargo: userData.cargo || 'Empleado'
    };

    // 5. Crear usuario usando el userId (ya sea el de Flutter o el generado)
    this.logger.log(`[CreateUser] Creando usuario en empresa: ${userData.empresaId}`);
    await this.userRepo.createUserWithId(userId, newUserData, avatarUrl || '', userData.empresaId!);

    // 6. Actualizar estado en listausers
    if (listCheck.exists) {
      this.logger.log(`[CreateUser] Actualizando estado en listausers a 'registrado'`);
      await this.userRepo.updateListaUserStatus(userData.cedula!, userId, 'registrado');
    }

    this.logger.log(`[CreateUser] Usuario creado exitosamente con ID: ${userId}`);

    return {
      uid: userId, // Devolvemos el ID final utilizado
      empresaId: userData.empresaId!,
      nombre: newUserData.nombre,
      apellido: newUserData.apellido,
      cedula: newUserData.cedula,
      correo: newUserData.correo,
      telefono: newUserData.telefono,
      genero: newUserData.genero,
      fechaNacimiento: newUserData.fechaNacimiento,
      usuario: newUserData.usuario,
      ruc: newUserData.ruc,
      sucursal: newUserData.sucursal,
      direccion: newUserData.direccion,
      branchId: newUserData.branchId,
      managerId: newUserData.managerId,
      latitud: newUserData.lat,
      longitud: newUserData.lng,
      avatar: newUserData.avatar,
      avatarMeta: newUserData.avatarMeta,
      createdAt: newUserData.createdAt,
      status: newUserData.status,
      message: 'Usuario creado exitosamente',
      avatarUploaded: !!file
    };
  }
}
