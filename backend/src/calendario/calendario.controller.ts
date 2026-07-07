import { Controller, Get, Patch, Param, Body, Query, ParseIntPipe, UseGuards } from '@nestjs/common';
import { CalendarioService } from './calendario.service';
import { UpdateEventoCalendarioDto } from './dto/update-evento.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../common/guards/roles.guard';
import { NombreRol } from '../roles/entities/rol.entity';

@Controller('calendario')
@UseGuards(JwtAuthGuard)
export class CalendarioController {
  constructor(private readonly calendarioService: CalendarioService) {}

  /** GET /api/calendario — todos los eventos del año */
  @Get()
  async findAll() {
    return this.calendarioService.findAll();
  }

  /** GET /api/calendario/mes?anio=2026&mes=7 — eventos de un mes */
  @Get('mes')
  async findByMes(
    @Query('anio', ParseIntPipe) anio: number,
    @Query('mes', ParseIntPipe) mes: number,
  ) {
    return this.calendarioService.findByMes(anio, mes);
  }

  /**
   * PATCH /api/calendario/:id — editar un evento del calendario.
   * Solo el Director puede modificar el calendario académico.
   */
  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(NombreRol.DIRECTOR)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEventoCalendarioDto,
  ) {
    return this.calendarioService.update(id, dto);
  }

  /**
   * PATCH /api/calendario/:id/toggle-aviso — activa/desactiva el aviso automático.
   * Endpoint específico para el toggle rápido desde la tarjeta del calendario.
   */
  @Patch(':id/toggle-aviso')
  @UseGuards(RolesGuard)
  @Roles(NombreRol.DIRECTOR)
  async toggleAviso(@Param('id', ParseIntPipe) id: number) {
    return this.calendarioService.toggleGeneraAviso(id);
  }
}
