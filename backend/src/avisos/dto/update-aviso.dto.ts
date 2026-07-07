import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateAvisoDto } from './create-aviso.dto';

/**
 * PATCH: todos los campos de CreateAvisoDto se vuelven opcionales.
 * Mantenemos las mismas reglas @ValidateIf de la clase base; class-validator
 * las sigue aplicando sobre los valores combinados (existente + parche).
 *
 * NOTA: la validación condicional de aulaReposicion/enlaceVirtual solo
 * se dispara si el campo llega en el body; el servicio se encarga de
 * fusionar con los valores existentes antes de persistir.
 */
export class UpdateAvisoDto extends PartialType(OmitType(CreateAvisoDto, [] as const)) {}
