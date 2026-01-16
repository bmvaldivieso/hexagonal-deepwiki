import { Module } from '@nestjs/common';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/user/auth.module';
import { FirebaseModule } from './infrastructure/database/firebase.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { SucursalesModule } from './modules/sucursales/sucursales.module';
import { KpisModule } from './modules/kpis/kpis.module';
import { HorariosModule } from './modules/horarios/horarios.module';
import { NotificacionesModule } from './modules/notificaciones/notificaciones.module';
import { SolicitudesModule } from './modules/solicitudes/solicitudes.module';

@Module({
  imports: [
    FirebaseModule, 
    UserModule, 
    AuthModule, 
    AttendanceModule, 
    SucursalesModule, 
    KpisModule, 
    HorariosModule, 
    NotificacionesModule, 
    SolicitudesModule
  ],
})
export class AppModule { }
