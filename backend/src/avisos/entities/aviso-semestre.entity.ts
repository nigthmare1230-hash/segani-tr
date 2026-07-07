import { Entity, ManyToOne, JoinColumn, PrimaryColumn } from 'typeorm';
import { Aviso } from './aviso.entity';
import { Semestre } from '../../semestres/entities/semestre.entity';

/**
 * Tabla puente N:M entre Aviso y Semestre.
 * PK compuesta (id_aviso, id_semestre). ON DELETE CASCADE en ambos lados.
 *
 * Convención de "Global": un Aviso dirigido a todos los semestres tiene
 * una única fila aquí apuntando al Semestre especial 'GLOBAL', en vez de
 * 9 filas individuales. El backend interpreta esa fila como "sin restricción".
 */
@Entity('aviso_semestre')
export class AvisoSemestre {
  @PrimaryColumn({ name: 'id_aviso' })
  idAviso: number;

  @PrimaryColumn({ name: 'id_semestre' })
  idSemestre: number;

  @ManyToOne(() => Aviso, (aviso) => aviso.semestres, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_aviso' })
  aviso: Aviso;

  @ManyToOne(() => Semestre, (semestre) => semestre.avisos, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'id_semestre' })
  semestre: Semestre;
}
