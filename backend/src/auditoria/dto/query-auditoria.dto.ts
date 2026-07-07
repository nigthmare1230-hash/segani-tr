import { IsEnum, IsOptional, IsDateString, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { AccionAuditoria, EntidadAuditoria } from '../entities/auditoria-log.entity';

export class QueryAuditoriaDto {
  @IsOptional()
  @IsEnum(AccionAuditoria, { message: 'Acción de auditoría no válida.' })
  accion?: AccionAuditoria;

  @IsOptional()
  @IsEnum(EntidadAuditoria, { message: 'Entidad de auditoría no válida.' })
  entidad?: EntidadAuditoria;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  idUsuario?: number;

  @IsOptional()
  @IsDateString({}, { message: 'desde debe ser una fecha ISO válida.' })
  desde?: string;

  @IsOptional()
  @IsDateString({}, { message: 'hasta debe ser una fecha ISO válida.' })
  hasta?: string;
}
