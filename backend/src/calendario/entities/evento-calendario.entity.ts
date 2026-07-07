import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

/**
 * Categorías de eventos del calendario académico.
 * Usadas para color-coding en el frontend.
 */
export enum CategoriaEvento {
  ACADEMICO   = 'ACADEMICO',    // exámenes, calificaciones, actividades de aula
  ADMINISTRATIVO = 'ADMINISTRATIVO', // planta docente, informes, PSA
  EXTENSION   = 'EXTENSION',    // congresos, ferias, aniversario
  RECESO      = 'RECESO',       // recesos oficiales
  INVESTIGACION = 'INVESTIGACION',
  POSGRADO    = 'POSGRADO',
}

// Color hex por categoría (usado en el frontend)
export const COLOR_CATEGORIA: Record<CategoriaEvento, string> = {
  [CategoriaEvento.ACADEMICO]:      '#2563eb',
  [CategoriaEvento.ADMINISTRATIVO]: '#7c3aed',
  [CategoriaEvento.EXTENSION]:      '#16a34a',
  [CategoriaEvento.RECESO]:         '#64748b',
  [CategoriaEvento.INVESTIGACION]:  '#d97706',
  [CategoriaEvento.POSGRADO]:       '#db2777',
};

@Entity('evento_calendario')
export class EventoCalendario {
  @PrimaryGeneratedColumn({ name: 'id_evento' })
  idEvento: number;

  @Column({ type: 'varchar', length: 200 })
  titulo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ name: 'fecha_inicio', type: 'date' })
  fechaInicio: string; // 'YYYY-MM-DD'

  @Column({ name: 'fecha_fin', type: 'date', nullable: true })
  fechaFin: string | null;

  @Column({ type: 'varchar', length: 30 })
  categoria: CategoriaEvento;

  /**
   * Si true: el cron job publica un Aviso automático en el día de inicio.
   * Si false: solo aparece en el calendario visual, sin generar aviso.
   */
  @Column({ name: 'genera_aviso', type: 'boolean', default: true })
  generaAviso: boolean;

  /** Para no publicar el aviso dos veces si el servidor se reinicia el mismo día. */
  @Column({ name: 'aviso_publicado', type: 'boolean', default: false })
  avisoPublicado: boolean;

  @Column({ name: 'responsable', type: 'varchar', length: 200, nullable: true })
  responsable: string | null;
}
