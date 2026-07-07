import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as XLSX from 'xlsx';
import * as bcrypt from 'bcryptjs';
import { Semestre } from '../semestres/entities/semestre.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Rol, NombreRol } from '../roles/entities/rol.entity';

export interface ResultadoImportacion {
  creados: number;
  omitidos: number;
  errores: string[];
}

@Injectable()
export class ImportacionService {
  constructor(
    @InjectRepository(Semestre)
    private readonly semestreRepo: Repository<Semestre>,

    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,

    @InjectRepository(Rol)
    private readonly rolRepo: Repository<Rol>,
  ) {}

  // ──────────────────────────────────────────────────────────────
  // IMPORTAR SEMESTRES desde Excel
  // Columna esperada: "Semestre" (ej: "1", "2", ..., "9", "GLOBAL")
  // ──────────────────────────────────────────────────────────────
  async importarSemestres(buffer: Buffer): Promise<ResultadoImportacion> {
    const filas = this.leerExcel(buffer);

    if (filas.length === 0) {
      throw new BadRequestException('El archivo Excel no contiene datos válidos.');
    }

    // Normalizar: aceptar columnas "Semestre", "semestre", "SEMESTRE", "nombre", etc.
    const columnasSemestre = ['Semestre', 'semestre', 'SEMESTRE', 'nombre', 'Nombre', 'NombreSemestre'];

    const resultado: ResultadoImportacion = { creados: 0, omitidos: 0, errores: [] };

    for (let i = 0; i < filas.length; i++) {
      const fila = filas[i];
      const lineaNum = i + 2; // +2 porque la fila 1 es el encabezado

      let nombreSemestre: string | undefined;
      for (const col of columnasSemestre) {
        if (fila[col] !== undefined && fila[col] !== null && fila[col] !== '') {
          nombreSemestre = String(fila[col]).trim();
          break;
        }
      }

      if (!nombreSemestre) {
        resultado.errores.push(`Fila ${lineaNum}: celda vacía, omitida.`);
        resultado.omitidos++;
        continue;
      }

      // Evitar duplicados
      const existe = await this.semestreRepo.findOne({ where: { nombreSemestre } });
      if (existe) {
        resultado.omitidos++;
        continue;
      }

      try {
        await this.semestreRepo.save(this.semestreRepo.create({ nombreSemestre }));
        resultado.creados++;
      } catch (err) {
        resultado.errores.push(`Fila ${lineaNum}: error al guardar "${nombreSemestre}".`);
      }
    }

    return resultado;
  }

  // ──────────────────────────────────────────────────────────────
  // IMPORTAR USUARIOS desde Excel
  // Columnas esperadas:
  //   NombreCompleto | CorreoInstitucional | Contrasenia | Rol
  // Roles válidos: Director, Secretaria, Estudiante, Docente
  // ──────────────────────────────────────────────────────────────
  async importarUsuarios(buffer: Buffer): Promise<ResultadoImportacion> {
    const filas = this.leerExcel(buffer);

    if (filas.length === 0) {
      throw new BadRequestException('El archivo Excel no contiene datos válidos.');
    }

    // Cargar todos los roles de una sola vez para no hacer N queries
    const roles = await this.rolRepo.find();
    const rolPorNombre = new Map<string, Rol>();
    for (const rol of roles) {
      rolPorNombre.set(rol.nombreRol.toLowerCase(), rol);
    }

    const resultado: ResultadoImportacion = { creados: 0, omitidos: 0, errores: [] };

    for (let i = 0; i < filas.length; i++) {
      const fila = filas[i];
      const lineaNum = i + 2;

      const nombreCompleto      = this.leerCelda(fila, ['NombreCompleto', 'Nombre', 'nombre_completo', 'nombre']);
      const correoInstitucional = this.leerCelda(fila, ['CorreoInstitucional', 'Correo', 'correo', 'email', 'Email']);
      const contrasenia         = this.leerCelda(fila, ['Contrasenia', 'Contraseña', 'Password', 'password', 'contrasenia']);
      const rolNombre           = this.leerCelda(fila, ['Rol', 'rol', 'Role', 'role', 'TipoUsuario']);

      // Validaciones básicas
      if (!nombreCompleto || !correoInstitucional || !contrasenia || !rolNombre) {
        resultado.errores.push(`Fila ${lineaNum}: faltan campos obligatorios (NombreCompleto, CorreoInstitucional, Contrasenia, Rol).`);
        resultado.omitidos++;
        continue;
      }

      if (!correoInstitucional.includes('@')) {
        resultado.errores.push(`Fila ${lineaNum}: correo inválido "${correoInstitucional}".`);
        resultado.omitidos++;
        continue;
      }

      if (contrasenia.length < 6) {
        resultado.errores.push(`Fila ${lineaNum}: contraseña muy corta (mínimo 6 caracteres).`);
        resultado.omitidos++;
        continue;
      }

      const rol = rolPorNombre.get(rolNombre.toLowerCase());
      if (!rol) {
        resultado.errores.push(`Fila ${lineaNum}: rol "${rolNombre}" no válido. Use: Director, Secretaria, Estudiante o Docente.`);
        resultado.omitidos++;
        continue;
      }

      // Evitar duplicados por correo
      const existe = await this.usuarioRepo.findOne({ where: { correoInstitucional } });
      if (existe) {
        resultado.omitidos++;
        continue;
      }

      try {
        const hash = await bcrypt.hash(contrasenia, 10);
        await this.usuarioRepo.save(
          this.usuarioRepo.create({
            nombreCompleto,
            correoInstitucional,
            contraseniaHash: hash,
            rol,
            activo: true,
          }),
        );
        resultado.creados++;
      } catch (err) {
        resultado.errores.push(`Fila ${lineaNum}: error al guardar usuario "${correoInstitucional}".`);
      }
    }

    return resultado;
  }

  // ──────────────────────────────────────────────────────────────
  // GENERAR plantilla Excel de semestres para descargar
  // ──────────────────────────────────────────────────────────────
  generarPlantillaSemestres(): Buffer {
    const wb = XLSX.utils.book_new();
    const datos = [
      ['Semestre'],
      ['1'],
      ['2'],
      ['3'],
      ['4'],
      ['5'],
      ['6'],
      ['7'],
      ['8'],
      ['9'],
      ['GLOBAL'],
    ];
    const ws = XLSX.utils.aoa_to_sheet(datos);
    ws['!cols'] = [{ wch: 20 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Semestres');
    return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
  }

  // ──────────────────────────────────────────────────────────────
  // GENERAR plantilla Excel de usuarios para descargar
  // ──────────────────────────────────────────────────────────────
  generarPlantillaUsuarios(): Buffer {
    const wb = XLSX.utils.book_new();
    const datos = [
      ['NombreCompleto', 'CorreoInstitucional', 'Contrasenia', 'Rol'],
      ['Juan Pérez López', 'juan.perez@uatf.edu.bo', 'Contrasenia123', 'Estudiante'],
      ['María Flores', 'maria.flores@uatf.edu.bo', 'Contrasenia123', 'Docente'],
      ['', '', '', ''],
      ['', '--- Roles válidos ---', '', ''],
      ['', 'Director', '', ''],
      ['', 'Secretaria', '', ''],
      ['', 'Estudiante', '', ''],
      ['', 'Docente', '', ''],
    ];
    const ws = XLSX.utils.aoa_to_sheet(datos);
    ws['!cols'] = [{ wch: 30 }, { wch: 35 }, { wch: 20 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Usuarios');
    return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
  }

  // ──────────────────────────────────────────────────────────────
  // Helpers privados
  // ──────────────────────────────────────────────────────────────
  private leerExcel(buffer: Buffer): Record<string, any>[] {
    try {
      const wb = XLSX.read(buffer, { type: 'buffer' });
      const ws = wb.Sheets[wb.SheetNames[0]];

      // Intentar leer desde la primera fila (Excel sin encabezados decorativos)
      const filasBruto: Record<string, any>[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

      if (filasBruto.length === 0) {
        throw new BadRequestException('El archivo Excel no contiene datos válidos.');
      }

      // Detectar si la primera fila es un encabezado real o decorativo.
      // Si la primera fila NO tiene ninguna de las columnas conocidas del sistema,
      // intentamos saltar filas hasta encontrar la fila de encabezados real.
      const columnasConocidas = [
        'NombreCompleto', 'nombre_completo', 'Nombre', 'nombre',
        'CorreoInstitucional', 'Correo', 'correo', 'email', 'Email',
        'Contrasenia', 'Contraseña', 'Password', 'password',
        'Rol', 'rol',
        'Semestre', 'semestre',
      ];

      const primeraFila = filasBruto[0];
      const tieneColumnasConocidas = Object.keys(primeraFila).some(k =>
        columnasConocidas.includes(k)
      );

      if (tieneColumnasConocidas) {
        // El Excel tiene encabezados directamente en la primera fila — formato simple
        return filasBruto.filter(f => Object.values(f).some(v => v !== ''));
      }

      // El Excel tiene filas decorativas (título, subtítulo, espacio).
      // Buscar la fila que contiene los encabezados reales buscando en el rango
      // usando sheet_to_json con header:1 (devuelve arrays en vez de objetos)
      const filasArray: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

      let filaEncabezado = -1;
      for (let i = 0; i < Math.min(filasArray.length, 10); i++) {
        const fila = filasArray[i];
        const tieneEncabezado = fila.some((v: any) =>
          columnasConocidas.includes(String(v).trim())
        );
        if (tieneEncabezado) {
          filaEncabezado = i;
          break;
        }
      }

      if (filaEncabezado === -1) {
        // No encontramos encabezados reconocibles — devolver lo que tenemos
        // y dejar que la validación fila por fila maneje los errores
        return filasBruto.filter(f => Object.values(f).some(v => v !== ''));
      }

      // Usar la fila encontrada como encabezados y parsear desde ahí
      const encabezados: string[] = filasArray[filaEncabezado].map((v: any) => String(v).trim());
      const filasDatos = filasArray.slice(filaEncabezado + 1);

      return filasDatos
        .filter(fila => fila.some((v: any) => v !== '' && v !== null && v !== undefined))
        .map(fila => {
          const obj: Record<string, any> = {};
          encabezados.forEach((enc, idx) => {
            if (enc) obj[enc] = fila[idx] ?? '';
          });
          return obj;
        });

    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException('No se pudo leer el archivo. Asegúrese de que sea un archivo Excel (.xlsx).');
    }
  }

  private leerCelda(fila: Record<string, any>, columnas: string[]): string {
    for (const col of columnas) {
      if (fila[col] !== undefined && fila[col] !== null && fila[col] !== '') {
        return String(fila[col]).trim();
      }
    }
    return '';
  }
}
