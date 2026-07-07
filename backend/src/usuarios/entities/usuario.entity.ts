import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Rol } from '../../roles/entities/rol.entity';
import { Aviso } from '../../avisos/entities/aviso.entity';
import { Lectura } from '../../avisos/entities/lectura.entity';

@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn({ name: 'id_usuario' })
  idUsuario: number;

  @Column({ name: 'nombre_completo', type: 'varchar', length: 150 })
  nombreCompleto: string;

  @Column({ name: 'correo_institucional', type: 'varchar', length: 100, unique: true })
  correoInstitucional: string;

  @Column({ name: 'contrasenia_hash', type: 'varchar', length: 255 })
  contraseniaHash: string;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;

  /**
   * Semestre activo del usuario (opcional).
   * Si está configurado en un Estudiante o Docente, el feed del frontend
   * filtra automáticamente para mostrar solo avisos de ese semestre + Globales.
   * null = sin filtro (ve todos los avisos).
   */
  @Column({ name: 'id_semestre_activo', type: 'int', nullable: true })
  idSemestreActivo: number | null;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @ManyToOne(() => Rol, (rol) => rol.usuarios, { eager: true, nullable: false })
  @JoinColumn({ name: 'id_rol' })
  rol: Rol;

  // Avisos que este usuario emitió (si su rol lo permite)
  @OneToMany(() => Aviso, (aviso) => aviso.emisor)
  avisosEmitidos: Aviso[];

  // Registro de lecturas de este usuario sobre los avisos
  @OneToMany(() => Lectura, (lectura) => lectura.usuario)
  lecturas: Lectura[];
}
