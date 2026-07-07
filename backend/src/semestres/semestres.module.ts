import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Semestre } from './entities/semestre.entity';
import { SemestresService } from './semestres.service';
import { SemestresController } from './semestres.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Semestre])],
  controllers: [SemestresController],
  providers: [SemestresService],
  exports: [TypeOrmModule, SemestresService],
})
export class SemestresModule {}
