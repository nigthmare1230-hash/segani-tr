import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Usuario } from './entities/usuario.entity';
import { UpdatePerfilDto } from './dto/update-perfil.dto';
import { CambiarContraseniaDto } from './dto/cambiar-contrasenia.dto';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { AccionAuditoria, EntidadAuditoria } from '../auditoria/entities/auditoria-log.entity';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  async findById(idUsuario: number): Promise<Usuario> {
    const usuario = await this.usuarioRepo.findOne({ where: { idUsuario } });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado.');
    }
    return usuario;
  }

  /**
   * Autogestión: el propio usuario actualiza su nombre completo.
   * No se permite cambiar correo ni rol desde aquí (eso queda fuera
   * de alcance de "autogestión" según lo acordado).
   */
  async actualizarPerfil(idUsuario: number, dto: UpdatePerfilDto): Promise<Usuario> {
    const usuario = await this.findById(idUsuario);

    const valoresAnteriores = {
      nombreCompleto: usuario.nombreCompleto,
      idSemestreActivo: usuario.idSemestreActivo,
    };

    if (dto.nombreCompleto !== undefined) {
      usuario.nombreCompleto = dto.nombreCompleto;
    }
    if (dto.idSemestreActivo !== undefined) {
      usuario.idSemestreActivo = dto.idSemestreActivo ?? null;
    }

    const actualizado = await this.usuarioRepo.save(usuario);

    await this.auditoriaService.registrar({
      accion: AccionAuditoria.EDITAR_PERFIL,
      entidad: EntidadAuditoria.USUARIO,
      entidadId: String(idUsuario),
      idUsuario,
      detalles: { antes: valoresAnteriores, despues: { nombreCompleto: actualizado.nombreCompleto } },
    });

    return actualizado;
  }

  /**
   * Cambio de contraseña con verificación obligatoria de la contraseña actual.
   */
  async cambiarContrasenia(idUsuario: number, dto: CambiarContraseniaDto): Promise<void> {
    const usuario = await this.findById(idUsuario);

    const passwordValido = await bcrypt.compare(dto.contraseniaActual, usuario.contraseniaHash);
    if (!passwordValido) {
      throw new UnauthorizedException('La contraseña actual es incorrecta.');
    }

    if (dto.contraseniaActual === dto.contraseniaNueva) {
      throw new BadRequestException('La nueva contraseña debe ser diferente a la actual.');
    }

    usuario.contraseniaHash = await bcrypt.hash(dto.contraseniaNueva, 10);
    await this.usuarioRepo.save(usuario);

    await this.auditoriaService.registrar({
      accion: AccionAuditoria.CAMBIAR_CONTRASENIA,
      entidad: EntidadAuditoria.USUARIO,
      entidadId: String(idUsuario),
      idUsuario,
      detalles: null, // nunca registramos contraseñas, ni hasheadas, en el log
    });
  }
}
