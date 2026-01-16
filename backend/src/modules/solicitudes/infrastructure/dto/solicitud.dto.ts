export class SolicitudDto {
  id?: string;
  fechaCreacion?: string; // ISO String
  fechaInicio?: string;
  fechaFin?: string;
  totalDias?: number;
  estado?: 'Pendiente' | 'Aprobado' | 'Rechazado';
  tipoSolicitud?: 'Vacaciones' | 'Ausencia' | 'Permiso';
  motivo?: string;
  adjuntos?: { nombre: string; url: string; tipo: string }[];
}

export class CreateSolicitudDto {
  fechaInicio?: string;
  fechaFin?: string;
  tipoSolicitud?: string;
  motivo?: string;
  adjuntos?: { nombre: string; url: string; tipo: string }[];
}