import {
  Controller,
  Post,
  Get,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { memoryStorage } from 'multer';
import { ImportacionService } from './importacion.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../common/guards/roles.guard';
import { NombreRol } from '../roles/entities/rol.entity';

// Multer con storage en memoria (no necesitamos guardar el archivo en disco)
const memStorage = memoryStorage();

const excelFileFilter = (
  _req: any,
  file: Express.Multer.File,
  callback: (error: Error | null, acceptFile: boolean) => void,
) => {
  const tiposPermitidos = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'application/vnd.ms-excel', // .xls
  ];
  if (tiposPermitidos.includes(file.mimetype)) {
    callback(null, true);
  } else {
    callback(new BadRequestException('Solo se aceptan archivos Excel (.xlsx).'), false);
  }
};

@Controller('importacion')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(NombreRol.DIRECTOR)
export class ImportacionController {
  constructor(private readonly importacionService: ImportacionService) {}

  // ── Plantillas para descargar ────────────────────────────────

  @Get('plantilla/semestres')
  descargarPlantillaSemestres(@Res() res: Response) {
    const buffer = this.importacionService.generarPlantillaSemestres();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="plantilla_semestres.xlsx"');
    res.send(buffer);
  }

  @Get('plantilla/usuarios')
  descargarPlantillaUsuarios(@Res() res: Response) {
    const buffer = this.importacionService.generarPlantillaUsuarios();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="plantilla_usuarios.xlsx"');
    res.send(buffer);
  }

  // ── Carga de Excel ───────────────────────────────────────────

  @Post('semestres')
  @UseInterceptors(
    FileInterceptor('archivo', {
      storage: memStorage,
      fileFilter: excelFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  async importarSemestres(@UploadedFile() archivo: Express.Multer.File) {
    if (!archivo) {
      throw new BadRequestException('No se recibió ningún archivo Excel.');
    }
    return this.importacionService.importarSemestres(archivo.buffer);
  }

  @Post('usuarios')
  @UseInterceptors(
    FileInterceptor('archivo', {
      storage: memStorage,
      fileFilter: excelFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  async importarUsuarios(@UploadedFile() archivo: Express.Multer.File) {
    if (!archivo) {
      throw new BadRequestException('No se recibió ningún archivo Excel.');
    }
    return this.importacionService.importarUsuarios(archivo.buffer);
  }
}
