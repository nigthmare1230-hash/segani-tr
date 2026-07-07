import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Aviso } from './entities/aviso.entity';
import { Adjunto } from './entities/adjunto.entity';
import { AvisoSemestre } from './entities/aviso-semestre.entity';
import { Lectura } from './entities/lectura.entity';
import { Semestre } from '../semestres/entities/semestre.entity';
import { AvisosService } from './avisos.service';
import { AvisosController } from './avisos.controller';
import { AvisosGateway } from './gateways/avisos.gateway';
import { AuditoriaModule } from '../auditoria/auditoria.module';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    TypeOrmModule.forFeature([Aviso, Adjunto, AvisoSemestre, Lectura, Semestre]),
    AuditoriaModule,
    // El Gateway necesita verificar JWT en el handshake del socket,
    // por eso este módulo también registra su propia instancia de JwtModule.
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET') ?? 'fallback_secret',
        signOptions: { expiresIn: config.get<string>('JWT_EXPIRES_IN') ?? '8h' },
      }),
    }),
  ],
  controllers: [AvisosController],
  providers: [AvisosService, AvisosGateway],
  exports: [AvisosService],
})
export class AvisosModule {}
