import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual, FindOptionsWhere } from 'typeorm';
import { AuditoriaLog, AccionAuditoria, EntidadAuditoria } from './entities/auditoria-log.entity';
import { QueryAuditoriaDto } from './dto/query-auditoria.dto';

export interface RegistrarAuditoriaParams {
  accion: AccionAuditoria;
  entidad: EntidadAuditoria;
  entidadId?: string | null;
  idUsuario?: number | null;
  detalles?: Record<string, any> | null;
}

@Injectable()
export class AuditoriaService {
  constructor(
    @InjectRepository(AuditoriaLog)
    private readonly auditoriaRepo: Repository<AuditoriaLog>,
  ) {}

  /**
   * Registra un evento de auditoría. Pensado para llamarse de forma
   * "fire and forget" desde otros servicios (Auth, Avisos, Usuarios)
   * sin que un fallo aquí bloquee la operación principal.
   */
  async registrar(params: RegistrarAuditoriaParams): Promise<void> {
    try {
      const log = this.auditoriaRepo.create({
        accion: params.accion,
        entidad: params.entidad,
        entidadId: params.entidadId ?? null,
        idUsuario: params.idUsuario ?? null,
        detalles: params.detalles ?? null,
      });
      await this.auditoriaRepo.save(log);
    } catch (error) {
      // No relanzamos: un fallo de auditoría nunca debe romper la operación de negocio.
      console.error('Error al registrar auditoría:', error);
    }
  }

  async findAll(query: QueryAuditoriaDto): Promise<AuditoriaLog[]> {
    const where: FindOptionsWhere<AuditoriaLog> = {};

    if (query.accion) where.accion = query.accion;
    if (query.entidad) where.entidad = query.entidad;
    if (query.idUsuario) where.idUsuario = query.idUsuario;

    if (query.desde && query.hasta) {
      where.fecha = Between(new Date(query.desde), new Date(query.hasta));
    } else if (query.desde) {
      where.fecha = MoreThanOrEqual(new Date(query.desde));
    } else if (query.hasta) {
      where.fecha = LessThanOrEqual(new Date(query.hasta));
    }

    return this.auditoriaRepo.find({
      where,
      order: { fecha: 'DESC' },
      take: 200, // límite razonable para no devolver el historial completo siempre
    });
  }
}
