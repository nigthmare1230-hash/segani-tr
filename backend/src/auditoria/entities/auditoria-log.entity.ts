import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';

export enum AccionAuditoria {
  LOGIN = 'LOGIN',
  CREAR_AVISO = 'CREAR_AVISO',
  EDITAR_AVISO = 'EDITAR_AVISO',
  ELIMINAR_AVISO = 'ELIMINAR_AVISO',
  EDITAR_PERFIL = 'EDITAR_PERFIL',
  CAMBIAR_CONTRASENIA = 'CAMBIAR_CONTRASENIA',
}

export enum EntidadAuditoria {
  AVISO = 'Aviso',
  USUARIO = 'Usuario',
}

/**
 * Log de auditoría genérico: quién hizo qué, sobre qué entidad, y cuándo.
 * `detalles` guarda un JSON con el estado relevante (ej: campos antes/después
 * en una edición) para que el Director pueda inspeccionar el cambio real,
 * no solo que "ocurrió una edición".
 */
@Entity('auditoria_logs')
export class AuditoriaLog {
  @PrimaryGeneratedColumn({ name: 'id_log' })
  idLog: number;

  @Column({ type: 'varchar', length: 30 })
  accion: AccionAuditoria;

  @Column({ type: 'varchar', length: 30 })
  entidad: EntidadAuditoria;

  @Column({ name: 'entidad_id', type: 'varchar', length: 50, nullable: true })
  entidadId: string | null;

  @ManyToOne(() => Usuario, { eager: true, nullable: true })
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario | null;

  @Column({ name: 'id_usuario', nullable: true })
  idUsuario: number | null;

  @Column({ type: 'jsonb', nullable: true })
  detalles: Record<string, any> | null;

  @CreateDateColumn({ name: 'fecha' })
  fecha: Date;
}
