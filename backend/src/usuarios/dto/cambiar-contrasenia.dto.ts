import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CambiarContraseniaDto {
  @IsString()
  @IsNotEmpty({ message: 'Debe ingresar su contraseña actual.' })
  contraseniaActual: string;

  @IsString()
  @MinLength(6, { message: 'La nueva contraseña debe tener al menos 6 caracteres.' })
  contraseniaNueva: string;
}
