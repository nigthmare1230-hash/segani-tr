import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { UpdatePerfilDto } from './dto/update-perfil.dto';
import { CambiarContraseniaDto } from './dto/cambiar-contrasenia.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, JwtUserPayload } from '../common/decorators/current-user.decorator';

/**
 * Endpoints de autogestión: cualquier usuario autenticado (Director,
 * Secretaria, Estudiante, Docente) opera SOLO sobre su propio perfil.
 * No hay gestión administrativa de terceros en este controller
 * (eso quedó fuera de alcance según lo acordado).
 */
@Controller('usuarios')
@UseGuards(JwtAuthGuard)
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get('me')
  async obtenerPerfil(@CurrentUser() user: JwtUserPayload) {
    const usuario = await this.usuariosService.findById(user.id);
    return {
      id: usuario.idUsuario,
      nombreCompleto: usuario.nombreCompleto,
      correoInstitucional: usuario.correoInstitucional,
      rol: usuario.rol.nombreRol,
      fechaCreacion: usuario.fechaCreacion,
      idSemestreActivo: usuario.idSemestreActivo ?? null,
    };
  }

  @Patch('me')
  async actualizarPerfil(@CurrentUser() user: JwtUserPayload, @Body() dto: UpdatePerfilDto) {
    const actualizado = await this.usuariosService.actualizarPerfil(user.id, dto);
    return {
      id: actualizado.idUsuario,
      nombreCompleto: actualizado.nombreCompleto,
      correoInstitucional: actualizado.correoInstitucional,
    };
  }

  @Patch('me/password')
  async cambiarContrasenia(@CurrentUser() user: JwtUserPayload, @Body() dto: CambiarContraseniaDto) {
    await this.usuariosService.cambiarContrasenia(user.id, dto);
    return { mensaje: 'Contraseña actualizada correctamente.' };
  }
}
