import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Aviso } from './aviso.entity';

/**
 * Adjuntos de un aviso (relación de composición: 1 Aviso -> N Adjuntos).
 * PK en UUID (no INT) por requerimiento explícito del esquema SSOT.
 * ON DELETE CASCADE: si se elimina el Aviso, sus adjuntos se eliminan también.
 */
@Entity('adjunto')
export class Adjunto {
  @PrimaryGeneratedColumn('uuid', { name: 'id_adjunto' })
  idAdjunto: string;

  @Column({ name: 'url_archivo', type: 'varchar', length: 255 })
  urlArchivo: string;

  @Column({ name: 'tipo_mimetype', type: 'varchar', length: 50 })
  tipoMimetype: string;

  @Column({ name: 'nombre_original', type: 'varchar', length: 255, nullable: true })
  nombreOriginal: string | null;

  @ManyToOne(() => Aviso, (aviso) => aviso.adjuntos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_aviso' })
  aviso: Aviso;

  @Column({ name: 'id_aviso' })
  idAviso: number;
}
