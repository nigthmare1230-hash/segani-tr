import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditoriaService } from './auditoria.service';
import { QueryAuditoriaDto } from './dto/query-auditoria.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../common/guards/roles.guard';
import { NombreRol } from '../roles/entities/rol.entity';

/**
 * Solo el Director puede consultar el log de auditoría.
 * Secretaria emite avisos pero no tiene visibilidad sobre el log completo
 * del sistema (decisión de negocio: la auditoría es una herramienta de
 * supervisión de la máxima autoridad, no de todos los emisores).
 */
@Controller('auditoria')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(NombreRol.DIRECTOR)
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  async findAll(@Query() query: QueryAuditoriaDto) {
    return this.auditoriaService.findAll(query);
  }
}
