import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { LoginDto } from './dto/login.dto';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { AccionAuditoria, EntidadAuditoria } from '../auditoria/entities/auditoria-log.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    private readonly jwtService: JwtService,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  async login(dto: LoginDto) {
    const usuario = await this.usuarioRepo.findOne({
      where: { correoInstitucional: dto.correoInstitucional },
      relations: ['rol'],
    });

    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('Credenciales incorrectas o usuario inactivo.');
    }

    const passwordValido = await bcrypt.compare(dto.password, usuario.contraseniaHash);
    if (!passwordValido) {
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    const payload = {
      sub: usuario.idUsuario,
      email: usuario.correoInstitucional,
      rol: usuario.rol.nombreRol,
    };
    const access_token = await this.jwtService.signAsync(payload);

    // Auditoría: registrar el login exitoso
    await this.auditoriaService.registrar({
      accion: AccionAuditoria.LOGIN,
      entidad: EntidadAuditoria.USUARIO,
      entidadId: String(usuario.idUsuario),
      idUsuario: usuario.idUsuario,
      detalles: { correo: usuario.correoInstitucional },
    });

    return {
      access_token,
      user: {
        id: usuario.idUsuario,
        nombreCompleto: usuario.nombreCompleto,
        correoInstitucional: usuario.correoInstitucional,
        rol: usuario.rol.nombreRol,
      },
    };
  }
}
