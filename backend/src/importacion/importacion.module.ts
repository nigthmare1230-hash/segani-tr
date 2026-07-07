import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Semestre } from '../semestres/entities/semestre.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Rol } from '../roles/entities/rol.entity';
import { ImportacionService } from './importacion.service';
import { ImportacionController } from './importacion.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Semestre, Usuario, Rol])],
  controllers: [ImportacionController],
  providers: [ImportacionService],
})
export class ImportacionModule {}
