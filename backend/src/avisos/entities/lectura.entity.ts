import { Entity, ManyToOne, JoinColumn, PrimaryColumn, CreateDateColumn } from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Aviso } from './aviso.entity';

/**
 * Bridge de analítica: registra qué usuario leyó qué aviso y cuándo.
 * PK compuesta de 3 columnas (id_usuario, id_aviso, fecha_lectura) según el SSOT.
 *
 * NOTA: a diferencia del esquema anterior (UNIQUE simple usuario+aviso),
 * aquí fecha_lectura forma parte de la PK, lo que técnicamente permite
 * múltiples lecturas registradas en timestamps distintos. El servicio
 * de aplicación sigue garantizando idempotencia a nivel de "primera lectura"
 * para no inflar el contador, pero el esquema en sí no lo impide por UNIQUE.
 */
@Entity('lectura')
export class Lectura {
  @PrimaryColumn({ name: 'id_usuario' })
  idUsuario: number;

  @PrimaryColumn({ name: 'id_aviso' })
  idAviso: number;

  @PrimaryColumn({ name: 'fecha_lectura', type: 'timestamp' })
  @CreateDateColumn()
  fechaLectura: Date;

  @ManyToOne(() => Usuario, (usuario) => usuario.lecturas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;

  @ManyToOne(() => Aviso, (aviso) => aviso.lecturas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_aviso' })
  aviso: Aviso;
}
