import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron } from '@nestjs/schedule';
import { EventoCalendario, CategoriaEvento, COLOR_CATEGORIA } from './entities/evento-calendario.entity';
import { AvisosService } from '../avisos/avisos.service';
import { CategoriaAviso } from '../avisos/entities/aviso.entity';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { NombreRol } from '../roles/entities/rol.entity';
import { UpdateEventoCalendarioDto } from './dto/update-evento.dto';

@Injectable()
export class CalendarioService {
  private readonly logger = new Logger(CalendarioService.name);

  constructor(
    @InjectRepository(EventoCalendario)
    private readonly eventoRepo: Repository<EventoCalendario>,

    @InjectDataSource()
    private readonly dataSource: DataSource,

    private readonly avisosService: AvisosService,
  ) {}

  async findAll(): Promise<EventoCalendario[]> {
    return this.eventoRepo.find({ order: { fechaInicio: 'ASC' } });
  }

  async findByMes(anio: number, mes: number): Promise<EventoCalendario[]> {
    const inicio = `${anio}-${String(mes).padStart(2, '0')}-01`;
    const fin = new Date(anio, mes, 0).toISOString().split('T')[0]; // último día del mes
    return this.eventoRepo
      .createQueryBuilder('e')
      .where('e.fecha_inicio <= :fin AND (e.fecha_fin >= :inicio OR e.fecha_inicio >= :inicio)', { inicio, fin })
      .orderBy('e.fecha_inicio', 'ASC')
      .getMany();
  }

  /**
   * Cron job: se ejecuta todos los días a las 08:00 (hora de Bolivia, UTC-4).
   * Expresión cron: '0 12 * * *' = 12:00 UTC = 08:00 Bolivia.
   *
   * Busca eventos cuya fecha_inicio coincide con HOY, que tienen
   * genera_aviso=true y aviso_publicado=false, y publica un Aviso
   * automático reutilizando AvisosService.create() con toda la lógica
   * de persistencia + broadcast WebSocket ya implementada.
   */
  @Cron('0 12 * * *', { name: 'publicar-avisos-calendario', timeZone: 'America/La_Paz' })
  async publicarAvisosDelDia(): Promise<void> {
    const hoy = new Date().toISOString().split('T')[0]; // 'YYYY-MM-DD'
    this.logger.log(`[Cron] Revisando eventos para hoy: ${hoy}`);

    const eventos = await this.eventoRepo.find({
      where: {
        fechaInicio: hoy,
        generaAviso: true,
        avisoPublicado: false,
      },
    });

    if (eventos.length === 0) {
      this.logger.log('[Cron] Sin eventos que publicar hoy.');
      return;
    }

    // Buscamos el primer Director activo para ser el "emisor" del aviso automático
    const director = await this.dataSource.getRepository(Usuario).findOne({
      where: { activo: true, rol: { nombreRol: NombreRol.DIRECTOR } },
      relations: ['rol'],
    });

    if (!director) {
      this.logger.error('[Cron] No hay ningún Director activo. No se pueden publicar avisos automáticos.');
      return;
    }

    for (const evento of eventos) {
      try {
        const fechaFinTexto = evento.fechaFin
          ? ` al ${this.formatearFecha(evento.fechaFin)}`
          : '';

        const contenido =
          `📅 Evento del Calendario Académico 2026\n\n` +
          `${evento.descripcion ?? ''}\n\n` +
          `📌 Período: ${this.formatearFecha(evento.fechaInicio)}${fechaFinTexto}\n` +
          `👤 Responsable: ${evento.responsable ?? 'Dirección de Carrera'}`;

        await this.avisosService.create(
          {
            titulo: evento.titulo,
            contenido: contenido.trim(),
            categoria: this.mapearCategoria(evento.categoria),
            prioridadAlerta: false, // los recordatorios automáticos son siempre silenciosos
            idsSemestre: undefined, // Global: llega a todos
          },
          director.idUsuario,
          [], // sin adjuntos
        );

        // Marcar como publicado para no duplicar si el servidor se reinicia
        await this.eventoRepo.update(evento.idEvento, { avisoPublicado: true });

        this.logger.log(`[Cron] Aviso publicado para evento: "${evento.titulo}"`);
      } catch (error) {
        this.logger.error(`[Cron] Error publicando aviso para "${evento.titulo}": ${(error as Error).message}`);
      }
    }
  }

  private formatearFecha(fechaStr: string): string {
    const [anio, mes, dia] = fechaStr.split('-');
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return `${parseInt(dia)} de ${meses[parseInt(mes) - 1]} de ${anio}`;
  }

  private mapearCategoria(cat: CategoriaEvento): CategoriaAviso {
    const mapa: Record<CategoriaEvento, CategoriaAviso> = {
      [CategoriaEvento.ACADEMICO]:      CategoriaAviso.ACADEMICO,
      [CategoriaEvento.ADMINISTRATIVO]: CategoriaAviso.INSTITUCIONAL,
      [CategoriaEvento.EXTENSION]:      CategoriaAviso.EVENTO,
      [CategoriaEvento.RECESO]:         CategoriaAviso.INSTITUCIONAL,
      [CategoriaEvento.INVESTIGACION]:  CategoriaAviso.ACADEMICO,
      [CategoriaEvento.POSGRADO]:       CategoriaAviso.ACADEMICO,
    };
    return mapa[cat];
  }

  async toggleGeneraAviso(idEvento: number): Promise<EventoCalendario> {
    const evento = await this.eventoRepo.findOne({ where: { idEvento } });
    if (!evento) {
      throw new NotFoundException(`Evento con ID ${idEvento} no encontrado.`);
    }
    evento.generaAviso = !evento.generaAviso;
    // Si se reactiva, resetear avisoPublicado para que el cron lo reintente
    if (evento.generaAviso) evento.avisoPublicado = false;
    return this.eventoRepo.save(evento);
  }

  async update(idEvento: number, dto: UpdateEventoCalendarioDto): Promise<EventoCalendario> {
    const evento = await this.eventoRepo.findOne({ where: { idEvento } });
    if (!evento) {
      throw new NotFoundException(`Evento con ID ${idEvento} no encontrado.`);
    }

    if (dto.titulo !== undefined) evento.titulo = dto.titulo;
    if (dto.descripcion !== undefined) evento.descripcion = dto.descripcion;
    if (dto.fechaInicio !== undefined) evento.fechaInicio = dto.fechaInicio;
    if (dto.fechaFin !== undefined) evento.fechaFin = dto.fechaFin;
    if (dto.categoria !== undefined) evento.categoria = dto.categoria;
    if (dto.responsable !== undefined) evento.responsable = dto.responsable;
    if (dto.generaAviso !== undefined) {
      evento.generaAviso = dto.generaAviso;
      // Si se reactiva generaAviso, resetear avisoPublicado para que el cron lo reintente
      if (dto.generaAviso) evento.avisoPublicado = false;
    }

    return this.eventoRepo.save(evento);
  }
}
