import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { NombreRol } from '../../roles/entities/rol.entity';

export const ROLES_KEY = 'roles';

// Uso: @Roles(NombreRol.DIRECTOR, NombreRol.SECRETARIA)
export const Roles = (...roles: NombreRol[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<NombreRol[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    if (!user || !requiredRoles.includes(user.rol)) {
      throw new ForbiddenException(
        `Acceso denegado. Se requiere el rol: ${requiredRoles.join(' o ')}.`,
      );
    }

    return true;
  }
}
