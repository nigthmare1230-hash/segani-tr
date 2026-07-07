import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Adjunto } from './adjunto.entity';
import { AvisoSemestre } from './aviso-semestre.entity';
import { Lectura } from './lectura.entity';

/**
 * Dominio cerrado de categorías. SUSPENSION y CAMBIO_HORARIO activan
 * la regla de validación condicional (aula_reposicion o enlace_virtual
 * obligatorios) -- ver CreateAvisoDto.
 */
export enum CategoriaAviso {
  ACADEMICO = 'ACADEMICO',
  INSTITUCIONAL = 'INSTITUCIONAL',
  EVENTO = 'EVENTO',
  SUSPENSION = 'SUSPENSION',
  CAMBIO_HORARIO = 'CAMBIO_HORARIO',
}

// Categorías que disparan la obligatoriedad de aula_reposicion / enlace_virtual
export const CATEGORIAS_REQUIEREN_REPOSICION = [
  CategoriaAviso.SUSPENSION,
  CategoriaAviso.CAMBIO_HORARIO,
];

@Entity('aviso')
export class Aviso {
  @PrimaryGeneratedColumn({ name: 'id_aviso' })
  idAviso: number;

  @Column({ type: 'varchar', length: 150 })
  titulo: string;

  @Column({ type: 'text' })
  contenido: string;

  @Column({
    type: 'varchar',
    length: 30,
  })
  categoria: CategoriaAviso;

  /**
   * Alerta de alta prioridad solicitada por el emisor.
   * El EFECTO real (sonido/toast vs. silencioso) depende del ROL del emisor,
   * resuelto en tiempo de broadcast por AvisosGateway, no aquí.
   */
  @Column({ name: 'prioridad_alerta', type: 'boolean', default: false })
  prioridadAlerta: boolean;

  // Obligatorios condicionalmente si categoria es SUSPENSION o CAMBIO_HORARIO
  @Column({ name: 'aula_reposicion', type: 'varchar', length: 100, nullable: true })
  aulaReposicion: string | null;

  @Column({ name: 'enlace_virtual', type: 'varchar', length: 255, nullable: true })
  enlaceVirtual: string | null;

  @CreateDateColumn({ name: 'fecha_publicacion' })
  fechaPublicacion: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fechaActualizacion: Date;

  @ManyToOne(() => Usuario, (usuario) => usuario.avisosEmitidos, { eager: true, nullable: false })
  @JoinColumn({ name: 'id_emisor' })
  emisor: Usuario;

  @OneToMany(() => Adjunto, (adjunto) => adjunto.aviso, { cascade: true })
  adjuntos: Adjunto[];

  @OneToMany(() => AvisoSemestre, (puente) => puente.aviso, { cascade: true })
  semestres: AvisoSemestre[];

  @OneToMany(() => Lectura, (lectura) => lectura.aviso)
  lecturas: Lectura[];
}
