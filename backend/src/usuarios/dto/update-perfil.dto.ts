import { IsOptional, IsString, MaxLength, MinLength, IsInt, IsPositive } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdatePerfilDto {
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'El nombre completo debe tener al menos 3 caracteres.' })
  @MaxLength(150)
  nombreCompleto?: string;

  /**
   * ID del semestre activo del usuario.
   * Cuando está configurado, el frontend filtra el feed automáticamente
   * para mostrar solo avisos del semestre propio + avisos Globales.
   * Enviar null para quitar el filtro (ver todos los avisos).
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'idSemestreActivo debe ser un número entero.' })
  @IsPositive({ message: 'idSemestreActivo debe ser un ID de semestre válido.' })
  idSemestreActivo?: number | null;
}
