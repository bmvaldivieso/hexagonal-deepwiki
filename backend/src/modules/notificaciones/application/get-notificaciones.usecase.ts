import { Injectable, Logger } from '@nestjs/common';
import { FirebaseNotificacionRepository } from '../infrastructure/repositories/notificacion.repository.firebase';

@Injectable()
export class GetNotificacionesUseCase {
    private readonly logger = new Logger(GetNotificacionesUseCase.name);

    constructor(
        private readonly repo: FirebaseNotificacionRepository,
    ) { }

    async execute(companyId: string, employeeId: string) {
        this.logger.debug('🚀 Ejecutando GetNotificacionesUseCase');
        this.logger.debug(`🏢 companyId: ${companyId}`);
        this.logger.debug(`👤 employeeId: ${employeeId}`);

        try {
            const rawData = await this.repo.findAll(companyId, employeeId);

            this.logger.debug(
                `📦 Notificaciones crudas recibidas: ${rawData?.length ?? 0}`,
            );

            if (!rawData || rawData.length === 0) {
                this.logger.warn(
                    '⚠️ No se encontraron notificaciones para este usuario',
                );
            }

            const result = rawData.map((notif) => {
                this.logger.debug(
                    `🔄 Procesando notificación ID: ${notif.id}`,
                );

                return {
                    id: notif.id,
                    titulo: notif.titulo || 'Sin título',
                    mensaje: notif.mensaje || '',
                    resumen: notif.resumen || notif.titulo,
                    fecha: notif.fecha || new Date().toISOString(),
                    imagen: notif.imagen || 'https://via.placeholder.com/300',
                    leido: notif.leido || false,
                    tipo: notif.tipo || 'General',
                };
            });

            this.logger.debug(
                `✅ Notificaciones procesadas correctamente: ${result.length}`,
            );

            return result;
        } catch (error) {
            if (error instanceof Error) {
                this.logger.error(
                    '🔥 Error ejecutando GetNotificacionesUseCase',
                    error.stack,
                );
            } else {
                this.logger.error(
                    '🔥 Error ejecutando GetNotificacionesUseCase (error desconocido)',
                    JSON.stringify(error),
                );
            }

            throw error;
        }

    }
}
