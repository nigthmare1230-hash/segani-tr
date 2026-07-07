import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { verificarTokenSocket } from '../../auth/ws-auth.util';
import { NombreRol } from '../../roles/entities/rol.entity';
import { Aviso } from '../entities/aviso.entity';

interface SocketAutenticado extends Socket {
  data: {
    userId?: number;
    rol?: string;
  };
}

/**
 * Gateway de avisos en tiempo real.
 *
 * AUTENTICACIÓN: el cliente debe enviar el JWT en el handshake
 * (auth.token o query.token). Sin token válido, el socket se rechaza
 * inmediatamente -- nadie escucha avisos sin haber iniciado sesión.
 *
 * SALAS: cada cliente se suscribe a una sala por semestre (`semestre:<id>`)
 * más una sala fija `semestre:GLOBAL` que todos los usuarios escuchan
 * automáticamente, ya que un aviso Global debe llegarles a todos.
 *
 * REGLA DE "RUIDO VISUAL" (sección 2.2 del SSOT):
 * El payload incluye `alertaSonora: boolean`, calculado aquí según el
 * ROL DEL EMISOR -- no según el simple valor de prioridadAlerta:
 *   - Director:   alertaSonora = prioridadAlerta
 *   - Secretaria: alertaSonora = false SIEMPRE (entrega silenciosa)
 * El frontend decide si mostrar toast bloqueante/sonido basándose en
 * este campo ya resuelto, no en el rol crudo.
 */
@WebSocketGateway({
  namespace: '/avisos',
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? (process.env.FRONTEND_URL ?? 'http://localhost:5173')
      : true,
    credentials: true,
  },
})
export class AvisosGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(AvisosGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  handleConnection(client: SocketAutenticado) {
    try {
      const token =
        (client.handshake.auth?.token as string) ??
        (client.handshake.query?.token as string);

      if (!token) {
        throw new Error('Token no proporcionado.');
      }

      const payload = verificarTokenSocket(this.jwtService, token);
      client.data.userId = payload.sub;
      client.data.rol = payload.rol;

      // Todo usuario autenticado escucha avisos Globales
      client.join('semestre:GLOBAL');

      this.logger.log(`Cliente conectado: usuario #${payload.sub} (${payload.rol})`);
    } catch (error) {
      this.logger.warn(`Conexión WS rechazada: ${(error as Error).message}`);
      client.emit('error_auth', { mensaje: 'Token inválido o ausente.' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: SocketAutenticado) {
    this.logger.log(`Cliente desconectado: usuario #${client.data?.userId ?? 'desconocido'}`);
  }

  /**
   * El cliente llama a este evento tras conectar para unirse a las salas
   * de los semestres que le interesan (ej: su propio semestre actual).
   * No se usa @SubscribeMessage decorador aquí para mantener el ejemplo
   * explícito -- ver método suscribirASemestres más abajo si se requiere
   * exponerlo como evento entrante.
   */

  /**
   * Emite un nuevo aviso a todas las salas de semestre correspondientes
   * (o a 'semestre:GLOBAL' si el aviso es para todos).
   * Llamado por AvisosService inmediatamente después de persistir en BD.
   */
  emitirNuevoAviso(aviso: Aviso, idsSemestreDestino: number[] | 'GLOBAL'): void {
    const alertaSonora = this.resolverAlertaSonora(aviso);

    const payload = {
      idAviso: aviso.idAviso,
      titulo: aviso.titulo,
      contenido: aviso.contenido,
      categoria: aviso.categoria,
      prioridadAlerta: aviso.prioridadAlerta,
      alertaSonora, // campo YA resuelto según el rol del emisor
      aulaReposicion: aviso.aulaReposicion,
      enlaceVirtual: aviso.enlaceVirtual,
      fechaPublicacion: aviso.fechaPublicacion,
      emisor: {
        id: aviso.emisor.idUsuario,
        nombreCompleto: aviso.emisor.nombreCompleto,
        rol: aviso.emisor.rol.nombreRol,
      },
    };

    if (idsSemestreDestino === 'GLOBAL') {
      this.server.to('semestre:GLOBAL').emit('nuevo_aviso', payload);
      return;
    }

    for (const idSemestre of idsSemestreDestino) {
      this.server.to(`semestre:${idSemestre}`).emit('nuevo_aviso', payload);
    }
  }

  /** Notifica edición de un aviso ya publicado (sin reabrir alertas sonoras). */
  emitirAvisoActualizado(aviso: Aviso): void {
    this.server.to('semestre:GLOBAL').emit('aviso_actualizado', {
      idAviso: aviso.idAviso,
      titulo: aviso.titulo,
      contenido: aviso.contenido,
    });
  }

  /** Notifica eliminación para que los clientes lo retiren del feed. */
  emitirAvisoEliminado(idAviso: number): void {
    this.server.to('semestre:GLOBAL').emit('aviso_eliminado', { idAviso });
  }

  private resolverAlertaSonora(aviso: Aviso): boolean {
    if (!aviso.prioridadAlerta) return false;
    // Secretaria: feed estrictamente silencioso, sin importar el flag.
    if (aviso.emisor.rol.nombreRol === NombreRol.SECRETARIA) return false;
    // Director: respeta el flag tal cual.
    return true;
  }
}
