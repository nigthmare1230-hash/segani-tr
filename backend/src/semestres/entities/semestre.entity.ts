import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { AvisoSemestre } from '../../avisos/entities/aviso-semestre.entity';

/**
 * Catálogo de semestres. Incluye 1° a 9° más una fila especial 'GLOBAL'
 * que representa "todos los semestres" sin tener que enumerarlos todos
 * en la tabla puente AVISO_SEMESTRE.
 */
@Entity('semestre')
export class Semestre {
  @PrimaryGeneratedColumn({ name: 'id_semestre' })
  idSemestre: number;

  @Column({ name: 'nombre_semestre', type: 'varchar', length: 50, unique: true })
  nombreSemestre: string; // Ej: '1', '2', ..., '9', 'GLOBAL'

  @OneToMany(() => AvisoSemestre, (puente) => puente.semestre)
  avisos: AvisoSemestre[];
}
