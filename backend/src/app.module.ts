import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { RolesModule } from './roles/roles.module';
import { SemestresModule } from './semestres/semestres.module';
import { AvisosModule } from './avisos/avisos.module';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { CalendarioModule } from './calendario/calendario.module';
import { ImportacionModule } from './importacion/importacion.module';

import { Rol } from './roles/entities/rol.entity';
import { Usuario } from './usuarios/entities/usuario.entity';
import { Semestre } from './semestres/entities/semestre.entity';
import { Aviso } from './avisos/entities/aviso.entity';
import { Adjunto } from './avisos/entities/adjunto.entity';
import { AvisoSemestre } from './avisos/entities/aviso-semestre.entity';
import { Lectura } from './avisos/entities/lectura.entity';
import { AuditoriaLog } from './auditoria/entities/auditoria-log.entity';
import { EventoCalendario } from './calendario/entities/evento-calendario.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),

    // Rate limiting global: máximo 60 requests por minuto por IP
    // El auth controller aplica límites más estrictos con @Throttle
    ThrottlerModule.forRoot([{
      ttl: 60000,  // ventana de 60 segundos
      limit: 60,   // máximo 60 requests por ventana (global)
    }]),

    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: parseInt(process.env.DB_PORT ?? '5433', 10),
      username: process.env.DB_USERNAME ?? 'postgres',
      password: process.env.DB_PASSWORD ?? 'postgres',
      database: process.env.DB_NAME ?? 'segani_tr',
      entities: [Rol, Usuario, Semestre, Aviso, Adjunto, AvisoSemestre, Lectura, AuditoriaLog, EventoCalendario],
      synchronize: process.env.NODE_ENV !== 'production',
      autoLoadEntities: true,
    }),

    AuthModule,
    RolesModule,
    UsuariosModule,
    SemestresModule,
    AvisosModule,
    AuditoriaModule,
    CalendarioModule,
    ImportacionModule,
  ],
})
export class AppModule {}
