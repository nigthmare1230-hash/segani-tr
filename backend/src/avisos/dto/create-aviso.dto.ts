import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsBoolean,
  IsArray,
  ValidateIf,
  MaxLength,
  IsOptional,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { CategoriaAviso, CATEGORIAS_REQUIEREN_REPOSICION } from '../entities/aviso.entity';

function transformarABooleano({ value }: { value: any }) {
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;
  return value;
}

/**
 * Convierte los IDs de semestre a un array de números.
 *
 * FormData puede enviar el array de varias formas:
 *   - Como array nativo: múltiples campos 'idsSemestre[]' → Express los parsea como array
 *   - Como JSON string: '[1,2,3]'
 *   - Como CSV: '1,2,3'
 *   - Ausente/vacío: undefined → el servicio usa GLOBAL
 */
function transformarSemestres({ value }: { value: any }): number[] | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (Array.isArray(value)) {
    const nums = value.map(Number).filter((n) => !isNaN(n) && n > 0);
    return nums.length > 0 ? nums : undefined;
  }
  if (typeof value === 'string') {
    // Intentar parsear como JSON
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        const nums = parsed.map(Number).filter((n) => !isNaN(n) && n > 0);
        return nums.length > 0 ? nums : undefined;
      }
    } catch { /* no era JSON */ }
    // Intentar como CSV
    const nums = value.split(',').map((v) => Number(v.trim())).filter((n) => !isNaN(n) && n > 0);
    return nums.length > 0 ? nums : undefined;
  }
  // Valor numérico único
  const num = Number(value);
  return !isNaN(num) && num > 0 ? [num] : undefined;
}

export class CreateAvisoDto {
  @IsString()
  @IsNotEmpty({ message: 'El título es obligatorio.' })
  @MaxLength(150)
  titulo: string;

  @IsString()
  @IsNotEmpty({ message: 'El contenido no puede estar vacío.' })
  contenido: string;

  @IsEnum(CategoriaAviso, { message: 'Categoría no válida.' })
  categoria: CategoriaAviso;

  @Transform(transformarABooleano)
  @IsBoolean({ message: 'prioridadAlerta debe ser un valor booleano.' })
  prioridadAlerta: boolean;

  @ValidateIf((o) => CATEGORIAS_REQUIEREN_REPOSICION.includes(o.categoria) && !o.enlaceVirtual)
  @IsNotEmpty({
    message: 'Para Suspensión o Cambio de Horario, indique un aula de reposición o un enlace virtual.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  aulaReposicion?: string;

  @ValidateIf((o) => CATEGORIAS_REQUIEREN_REPOSICION.includes(o.categoria) && !o.aulaReposicion)
  @IsNotEmpty({
    message: 'Para Suspensión o Cambio de Horario, indique un aula de reposición o un enlace virtual.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  enlaceVirtual?: string;

  /**
   * IDs de semestres destino. Puede ser undefined (se usa GLOBAL en el servicio),
   * o un array con al menos un ID válido.
   *
   * @IsOptional() DEBE ir primero para que class-validator lo salte cuando
   * la función @Transform devuelva undefined.
   * NO se usa @ArrayMinSize porque cuando el valor es undefined @IsOptional()
   * ya cortocircuita la validación — @IsArray() solo se ejecuta si el campo
   * tiene un valor no-nulo/no-undefined.
   */
  @IsOptional()
  @Transform(transformarSemestres)
  @IsArray({ message: 'idsSemestre debe ser un array de IDs.' })
  idsSemestre?: number[];
}
