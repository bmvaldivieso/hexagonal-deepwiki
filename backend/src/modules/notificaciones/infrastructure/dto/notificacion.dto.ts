export class NotificacionDto {
  id?: string;
  titulo?: string;
  mensaje?: string;
  resumen?: string; // Opcional, si no hay usa titulo
  fecha?: string;
  imagen?: string;
  leido?: boolean;
  tipo?: string;
}