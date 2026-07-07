import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource } from 'typeorm';
import { Aviso } from './entities/aviso.entity';
import { Adjunto } from './entities/adjunto.entity';
import { AvisoSemestre } from './entities/aviso-semestre.entity';
import { Lectura } from './entities/lectura.entity';
import { Semestre } from '../semestres/entities/semestre.entity';
import { CreateAvisoDto } from './dto/create-aviso.dto';
import { UpdateAvisoDto } from './dto/update-aviso.dto';
import { AvisosGateway } from './gateways/avisos.gateway';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { AccionAuditoria, EntidadAuditoria } from '../auditoria/entities/auditoria-log.entity';
import { JwtUserPayload } from '../common/decorators/current-user.decorator';

const NOMBRE_SEMESTRE_GLOBAL = 'GLOBAL';

@Injectable()
export class AvisosService {
  constructor(
    @InjectRepository(Aviso)
    private readonly avisoRepo: Repository<Aviso>,

    @InjectRepository(Adjunto)
    private readonly adjuntoRepo: Repository<Adjunto>,

    @InjectRepository(AvisoSemestre)
    private readonly avisoSemestreRepo: Repository<AvisoSemestre>,

    @InjectRepository(Lectura)
    private readonly lecturaRepo: Repository<Lectura>,

    @InjectRepository(Semestre)
    private readonly semestreRepo: Repository<Semestre>,

    private readonly dataSource: DataSource,
    private readonly avisosGateway: AvisosGateway,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  // ──────────────────────────────────────────────────────────────
  // Crear aviso (HU-02 + HU-05) — persiste, adjunta archivos,
  // resuelve semestres, audita y emite por WebSocket.
  // ──────────────────────────────────────────────────────────────
  async create(
    dto: CreateAvisoDto,
    idEmisor: number,
    archivos: Express.Multer.File[] = [],
  ): Promise<Aviso> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const aviso = queryRunner.manager.create(Aviso, {
        titulo: dto.titulo,
        contenido: dto.contenido,
        categoria: dto.categoria,
        prioridadAlerta: dto.prioridadAlerta,
        aulaReposicion: dto.aulaReposicion ?? null,
        enlaceVirtual: dto.enlaceVirtual ?? null,
        emisor: { idUsuario: idEmisor } as any,
      });
      const avisoGuardado = await queryRunner.manager.save(aviso);

      // Adjuntos: 1 Aviso -> N Adjuntos (HU-05)
      if (archivos.length > 0) {
        const adjuntos = archivos.map((archivo) =>
          queryRunner.manager.create(Adjunto, {
            urlArchivo: `/uploads/${archivo.filename}`,
            tipoMimetype: archivo.mimetype,
            nombreOriginal: archivo.originalname,
            idAviso: avisoGuardado.idAviso,
          }),
        );
        await queryRunner.manager.save(adjuntos);
      }

      // Semestres destino: si no se especifican, va a GLOBAL
      const idsSemestre = await this.resolverIdsSemestre(dto.idsSemestre, queryRunner.manager);
      const puentes = idsSemestre.map((idSemestre) =>
        queryRunner.manager.create(AvisoSemestre, {
          idAviso: avisoGuardado.idAviso,
          idSemestre,
        }),
      );
      await queryRunner.manager.save(puentes);

      await queryRunner.commitTransaction();

      // Recargamos con relaciones completas para el broadcast y la respuesta
      const avisoCompleto = await this.findOne(avisoGuardado.idAviso);

      await this.auditoriaService.registrar({
        accion: AccionAuditoria.CREAR_AVISO,
        entidad: EntidadAuditoria.AVISO,
        entidadId: String(avisoCompleto.idAviso),
        idUsuario: idEmisor,
        detalles: { titulo: avisoCompleto.titulo, categoria: avisoCompleto.categoria },
      });

      const esGlobal = await this.esDestinoGlobal(avisoCompleto.idAviso);
      this.avisosGateway.emitirNuevoAviso(
        avisoCompleto,
        esGlobal ? 'GLOBAL' : idsSemestre,
      );

      return avisoCompleto;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException('Error al crear el aviso: ' + (error as Error).message);
    } finally {
      await queryRunner.release();
    }
  }

  // ──────────────────────────────────────────────────────────────
  // Listar avisos (feed). Filtros opcionales por categoría/semestre
  // se aplican en el controller vía query params -> aquí recibimos
  // ya resuelto qué traer.
  // ──────────────────────────────────────────────────────────────
  async findAll(): Promise<Aviso[]> {
    return this.avisoRepo.find({
      relations: ['adjuntos', 'semestres', 'semestres.semestre', 'emisor', 'emisor.rol'],
      order: { fechaPublicacion: 'DESC' },
    });
  }

  async findOne(idAviso: number): Promise<Aviso> {
    const aviso = await this.avisoRepo.findOne({
      where: { idAviso },
      relations: ['adjuntos', 'semestres', 'semestres.semestre', 'emisor', 'emisor.rol'],
    });
    if (!aviso) {
      throw new NotFoundException(`Aviso con ID ${idAviso} no encontrado.`);
    }
    return aviso;
  }

  // ──────────────────────────────────────────────────────────────
  // Editar aviso — solo el emisor original o cualquier Director
  // (el Director, como máxima autoridad, puede corregir avisos
  // de Secretaria; Secretaria no puede editar avisos del Director).
  // ──────────────────────────────────────────────────────────────
  async update(idAviso: number, dto: UpdateAvisoDto, usuarioActual: JwtUserPayload): Promise<Aviso> {
    const aviso = await this.findOne(idAviso);
    this.verificarPermisoEdicion(aviso, usuarioActual);

    const valoresAnteriores = {
      titulo: aviso.titulo,
      contenido: aviso.contenido,
      categoria: aviso.categoria,
      prioridadAlerta: aviso.prioridadAlerta,
      aulaReposicion: aviso.aulaReposicion,
      enlaceVirtual: aviso.enlaceVirtual,
    };

    if (dto.titulo !== undefined) aviso.titulo = dto.titulo;
    if (dto.contenido !== undefined) aviso.contenido = dto.contenido;
    if (dto.categoria !== undefined) aviso.categoria = dto.categoria;
    if (dto.prioridadAlerta !== undefined) aviso.prioridadAlerta = dto.prioridadAlerta;
    if (dto.aulaReposicion !== undefined) aviso.aulaReposicion = dto.aulaReposicion;
    if (dto.enlaceVirtual !== undefined) aviso.enlaceVirtual = dto.enlaceVirtual;

    const actualizado = await this.avisoRepo.save(aviso);

    await this.auditoriaService.registrar({
      accion: AccionAuditoria.EDITAR_AVISO,
      entidad: EntidadAuditoria.AVISO,
      entidadId: String(idAviso),
      idUsuario: usuarioActual.id,
      detalles: {
        antes: valoresAnteriores,
        despues: {
          titulo: actualizado.titulo,
          contenido: actualizado.contenido,
          categoria: actualizado.categoria,
          prioridadAlerta: actualizado.prioridadAlerta,
          aulaReposicion: actualizado.aulaReposicion,
          enlaceVirtual: actualizado.enlaceVirtual,
        },
      },
    });

    this.avisosGateway.emitirAvisoActualizado(actualizado);

    return this.findOne(idAviso);
  }

  // ──────────────────────────────────────────────────────────────
  // Eliminar aviso — borrado físico. CASCADE elimina Adjuntos,
  // AvisoSemestre y Lectura asociados automáticamente (FK ON DELETE CASCADE).
  // ──────────────────────────────────────────────────────────────
  async remove(idAviso: number, usuarioActual: JwtUserPayload): Promise<void> {
    const aviso = await this.findOne(idAviso);
    this.verificarPermisoEdicion(aviso, usuarioActual);

    await this.auditoriaService.registrar({
      accion: AccionAuditoria.ELIMINAR_AVISO,
      entidad: EntidadAuditoria.AVISO,
      entidadId: String(idAviso),
      idUsuario: usuarioActual.id,
      detalles: { titulo: aviso.titulo, categoria: aviso.categoria },
    });

    await this.avisoRepo.remove(aviso);
    this.avisosGateway.emitirAvisoEliminado(idAviso);
  }

  // ──────────────────────────────────────────────────────────────
  // Marcar como leído (Estudiante/Docente). Idempotente: si ya existe
  // una lectura de este usuario sobre este aviso, no duplica.
  // ──────────────────────────────────────────────────────────────
  async marcarComoLeido(idAviso: number, idUsuario: number): Promise<{ mensaje: string }> {
    const aviso = await this.findOne(idAviso);

    const yaLeido = await this.lecturaRepo.findOne({
      where: { idAviso: aviso.idAviso, idUsuario },
    });

    if (yaLeido) {
      return { mensaje: 'El aviso ya estaba registrado como leído.' };
    }

    const lectura = this.lecturaRepo.create({ idAviso: aviso.idAviso, idUsuario });
    await this.lecturaRepo.save(lectura);

    return { mensaje: 'Lectura registrada correctamente.' };
  }

  // ──────────────────────────────────────────────────────────────
  // Helpers privados
  // ──────────────────────────────────────────────────────────────

  /** Solo el emisor original o un Director pueden editar/eliminar. */
  private verificarPermisoEdicion(aviso: Aviso, usuarioActual: JwtUserPayload): void {
    const esElEmisor = aviso.emisor.idUsuario === usuarioActual.id;
    const esDirector = usuarioActual.rol === 'Director';

    if (!esElEmisor && !esDirector) {
      throw new ForbiddenException('No tiene permiso para modificar este aviso.');
    }
  }

  /**
   * Resuelve la lista final de IDs de semestre a partir del DTO.
   * Si no se especifica nada, devuelve el ID de la fila 'GLOBAL'.
   */
  private async resolverIdsSemestre(
    idsSemestre: number[] | undefined,
    manager = this.semestreRepo.manager,
  ): Promise<number[]> {
    if (!idsSemestre || idsSemestre.length === 0) {
      const global = await manager.findOne(Semestre, {
        where: { nombreSemestre: NOMBRE_SEMESTRE_GLOBAL },
      });
      if (!global) {
        throw new InternalServerErrorException(
          'El semestre GLOBAL no está configurado. Ejecute el seed.',
        );
      }
      return [global.idSemestre];
    }
    return idsSemestre;
  }

  private async esDestinoGlobal(idAviso: number): Promise<boolean> {
    const puente = await this.avisoSemestreRepo.findOne({
      where: { idAviso },
      relations: ['semestre'],
    });
    return puente?.semestre?.nombreSemestre === NOMBRE_SEMESTRE_GLOBAL;
  }
}
