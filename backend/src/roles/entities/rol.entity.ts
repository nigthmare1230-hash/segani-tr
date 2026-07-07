import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';

/**
 * Nombres de rol soportados por el sistema.
 * - Director y Secretaria: EMISORES de avisos (pueden publicar/editar/eliminar).
 * - Estudiante y Docente: LECTORES (solo consumen el feed y marcan lecturas).
 *
 * NOTA DE NEGOCIO: Director y Secretaria emiten avisos, pero su `prioridad_alerta`
 * se comporta distinto en el broadcast WebSocket:
 *   - Director   -> alerta visual/sonora (toast bloqueante) si prioridad_alerta = true
 *   - Secretaria -> SIEMPRE entrega silenciosa, sin importar prioridad_alerta
 * Esta regla se aplica en AvisosGateway, no en la entidad.
 */
export enum NombreRol {
  DIRECTOR = 'Director',
  SECRETARIA = 'Secretaria',
  ESTUDIANTE = 'Estudiante',
  DOCENTE = 'Docente',
}

// Roles que tienen permiso para emitir (crear/editar/eliminar) avisos
export const ROLES_EMISORES = [NombreRol.DIRECTOR, NombreRol.SECRETARIA];

@Entity('rol')
export class Rol {
  @PrimaryGeneratedColumn({ name: 'id_rol' })
  idRol: number;

  @Column({ name: 'nombre_rol', type: 'varchar', length: 50, unique: true })
  nombreRol: NombreRol;

  @OneToMany(() => Usuario, (usuario) => usuario.rol)
  usuarios: Usuario[];
}
