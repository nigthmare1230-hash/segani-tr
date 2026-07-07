import { Controller, Get, UseGuards } from '@nestjs/common';
import { SemestresService } from './semestres.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('semestres')
@UseGuards(JwtAuthGuard)
export class SemestresController {
  constructor(private readonly semestresService: SemestresService) {}

  @Get()
  async findAll() {
    return this.semestresService.findAll();
  }
}
