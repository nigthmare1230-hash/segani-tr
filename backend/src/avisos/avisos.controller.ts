import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { AvisosService } from './avisos.service';
import { CreateAvisoDto } from './dto/create-aviso.dto';
import { UpdateAvisoDto } from './dto/update-aviso.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../common/guards/roles.guard';
import { CurrentUser, JwtUserPayload } from '../common/decorators/current-user.decorator';
import { NombreRol } from '../roles/entities/rol.entity';

// ────────────────────────────────────────────────────────────────
// Multer: almacenamiento en disco + filtro estricto (HU-05)
// Tipos permitidos: PDF, PNG, JPG. Máximo 5MB por archivo.
// ────────────────────────────────────────────────────────────────
const ADJUNTOS_MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB, según HU-05

const multerStorage = diskStorage({
  destination: join(process.cwd(), 'uploads'),
  filename: (_req, file, callback) => {
    const uniqueSuffix = `${Date.now()}-${uuidv4()}`;
    const ext = extname(file.originalname).toLowerCase();
    callback(null, `${uniqueSuffix}${ext}`);
  },
});

const adjuntoFileFilter = (
  _req: any,
  file: Express.Multer.File,
  callback: (error: Error | null, acceptFile: boolean) => void,
) => {
  const tiposPermitidos = ['application/pdf', 'image/png', 'image/jpeg'];
  if (tiposPermitidos.includes(file.mimetype)) {
    callback(null, true);
  } else {
    callback(
      new BadRequestException(
        `Tipo de archivo no permitido: ${file.mimetype}. Solo se aceptan PDF, PNG y JPG.`,
      ),
      false,
    );
  }
};

@Controller('avisos')
export class AvisosController {
  constructor(private readonly avisosService: AvisosService) {}

  /**
   * GET /api/avisos
   * Feed completo. Filtros (categoría, semestre) se aplican del lado
   * del cliente sobre este resultado, según HU-01 ("Async client filters").
   */
  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll() {
    return this.avisosService.findAll();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.avisosService.findOne(id);
  }

  /**
   * POST /api/avisos
   * Solo Director y Secretaria pueden publicar (HU-02).
   * Hasta 5 adjuntos por aviso (HU-05), 5MB cada uno.
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(NombreRol.DIRECTOR, NombreRol.SECRETARIA)
  @UseInterceptors(
    FilesInterceptor('adjuntos', 5, {
      storage: multerStorage,
      fileFilter: adjuntoFileFilter,
      limits: { fileSize: ADJUNTOS_MAX_SIZE_BYTES },
    }),
  )
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: CreateAvisoDto,
    @CurrentUser() user: JwtUserPayload,
    @UploadedFiles() adjuntos: Express.Multer.File[] = [],
  ) {
    return this.avisosService.create(dto, user.id, adjuntos);
  }

  /**
   * PATCH /api/avisos/:id
   * Solo el emisor original o un Director (verificado en el service).
   */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(NombreRol.DIRECTOR, NombreRol.SECRETARIA)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAvisoDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    return this.avisosService.update(id, dto, user);
  }

  /**
   * DELETE /api/avisos/:id
   * Borrado físico. Solo el emisor original o un Director.
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(NombreRol.DIRECTOR, NombreRol.SECRETARIA)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtUserPayload) {
    await this.avisosService.remove(id, user);
  }

  /**
   * POST /api/avisos/:id/leido
   * Cualquier usuario autenticado registra su lectura del aviso.
   */
  @Post(':id/leido')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async marcarComoLeido(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtUserPayload) {
    return this.avisosService.marcarComoLeido(id, user.id);
  }
}
