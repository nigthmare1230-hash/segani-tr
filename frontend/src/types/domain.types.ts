export type NombreRol = 'Director' | 'Secretaria' | 'Estudiante' | 'Docente'

export interface AuthUser {
  id: number
  nombreCompleto: string
  correoInstitucional: string
  rol: NombreRol
}

export interface LoginResponse {
  access_token: string
  user: AuthUser
}

export type CategoriaAviso =
  | 'ACADEMICO'
  | 'INSTITUCIONAL'
  | 'EVENTO'
  | 'SUSPENSION'
  | 'CAMBIO_HORARIO'

export const CATEGORIAS_REQUIEREN_REPOSICION: CategoriaAviso[] = ['SUSPENSION', 'CAMBIO_HORARIO']

export interface Semestre {
  idSemestre: number
  nombreSemestre: string
}

export interface Adjunto {
  idAdjunto: string
  urlArchivo: string
  tipoMimetype: string
  nombreOriginal: string | null
}

export interface AvisoSemestreVinculo {
  idSemestre: number
  semestre: Semestre
}

export interface Aviso {
  idAviso: number
  titulo: string
  contenido: string
  categoria: CategoriaAviso
  prioridadAlerta: boolean
  aulaReposicion: string | null
  enlaceVirtual: string | null
  fechaPublicacion: string
  fechaActualizacion: string
  emisor: {
    idUsuario: number
    nombreCompleto: string
    rol: { nombreRol: NombreRol }
  }
  adjuntos: Adjunto[]
  semestres: AvisoSemestreVinculo[]
}

// Payload recibido vía WebSocket al crear un aviso (forma reducida)
export interface AvisoTiempoReal {
  idAviso: number
  titulo: string
  contenido: string
  categoria: CategoriaAviso
  prioridadAlerta: boolean
  alertaSonora: boolean
  aulaReposicion: string | null
  enlaceVirtual: string | null
  fechaPublicacion: string
  emisor: {
    id: number
    nombreCompleto: string
    rol: NombreRol
  }
}
