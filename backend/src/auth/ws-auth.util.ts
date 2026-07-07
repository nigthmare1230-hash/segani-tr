import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from './jwt.strategy';

/**
 * Verifica y decodifica un token JWT fuera del ciclo de Guards HTTP.
 * Usado por AvisosGateway para autenticar el handshake de Socket.IO,
 * donde no aplica el JwtAuthGuard estándar (no hay request/response HTTP).
 *
 * Lanza si el token es inválido o expiró; el caller (Gateway) debe
 * capturar el error y desconectar el socket.
 */
export function verificarTokenSocket(jwtService: JwtService, token: string): JwtPayload {
  return jwtService.verify<JwtPayload>(token);
}
