import { IsString, IsEnum, IsBoolean, IsOptional, IsDateString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { CategoriaEvento } from '../entities/evento-calendario.entity';

function toBoolean({ value }: { value: any }) {
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;
  return value;
}

export class UpdateEventoCalendarioDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  titulo?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsDateString({}, { message: 'fechaInicio debe ser una fecha válida (YYYY-MM-DD).' })
  fechaInicio?: string;

  @IsOptional()
  @IsDateString({}, { message: 'fechaFin debe ser una fecha válida (YYYY-MM-DD).' })
  fechaFin?: string | null;

  @IsOptional()
  @IsEnum(CategoriaEvento, { message: 'Categoría de evento no válida.' })
  categoria?: CategoriaEvento;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  generaAviso?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  responsable?: string;
}
