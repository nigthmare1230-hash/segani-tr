import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventoCalendario } from './entities/evento-calendario.entity';
import { CalendarioService } from './calendario.service';
import { CalendarioController } from './calendario.controller';
import { AvisosModule } from '../avisos/avisos.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([EventoCalendario]),
    AvisosModule, // para inyectar AvisosService en el cron job
  ],
  controllers: [CalendarioController],
  providers: [CalendarioService],
  exports: [CalendarioService],
})
export class CalendarioModule {}
