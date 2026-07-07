import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Semestre } from './entities/semestre.entity';

@Injectable()
export class SemestresService {
  constructor(
    @InjectRepository(Semestre)
    private readonly semestreRepo: Repository<Semestre>,
  ) {}

  async findAll(): Promise<Semestre[]> {
    return this.semestreRepo.find({ order: { idSemestre: 'ASC' } });
  }
}
