import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (info instanceof TokenExpiredError) {
      throw new UnauthorizedException('El token de sesión ha expirado. Inicie sesión nuevamente.');
    }
    if (info instanceof JsonWebTokenError) {
      throw new UnauthorizedException('Token de autenticación inválido.');
    }
    if (err || !user) {
      throw new UnauthorizedException('No autorizado. Se requiere autenticación.');
    }
    return user;
  }
}
