/**
 * Script de seed: crea roles, semestres y usuarios de prueba.
 * Ejecutar con: npm run seed
 *
 * Credenciales generadas:
 *   Director:   director@uatf.edu.bo   / Director123
 *   Secretaria: secretaria@uatf.edu.bo / Secretaria123
 *   Estudiante: estudiante@uatf.edu.bo / Estudiante123
 */
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
import { Rol, NombreRol } from './roles/entities/rol.entity';
import { Usuario } from './usuarios/entities/usuario.entity';
import { Semestre } from './semestres/entities/semestre.entity';
import { Aviso } from './avisos/entities/aviso.entity';
import { Adjunto } from './avisos/entities/adjunto.entity';
import { AvisoSemestre } from './avisos/entities/aviso-semestre.entity';
import { Lectura } from './avisos/entities/lectura.entity';
import { AuditoriaLog } from './auditoria/entities/auditoria-log.entity';
import { EventoCalendario } from './calendario/entities/evento-calendario.entity';
import { seedCalendario } from './calendario/calendario.seed';

dotenv.config();

async function seed() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5433', 10),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'segani_tr',
    entities: [Rol, Usuario, Semestre, Aviso, Adjunto, AvisoSemestre, Lectura, AuditoriaLog, EventoCalendario],
    synchronize: true,
  });

  await dataSource.initialize();
  console.log('📡 Conectado a la base de datos.');

  // ── 1. Roles ──────────────────────────────────────────────────
  const rolRepo = dataSource.getRepository(Rol);
  const rolesMap = new Map<NombreRol, Rol>();

  for (const nombreRol of Object.values(NombreRol)) {
    let rol = await rolRepo.findOne({ where: { nombreRol } });
    if (!rol) {
      rol = await rolRepo.save(rolRepo.create({ nombreRol }));
      console.log(`✅ Rol creado: ${nombreRol}`);
    } else {
      console.log(`⚠️  Rol ya existe: ${nombreRol} (omitido)`);
    }
    rolesMap.set(nombreRol, rol);
  }

  // ── 2. Semestres (1 al 9 + GLOBAL) ──────────────────────────
  const semestreRepo = dataSource.getRepository(Semestre);
  const nombresSemestre = [...Array.from({ length: 9 }, (_, i) => String(i + 1)), 'GLOBAL'];

  for (const nombreSemestre of nombresSemestre) {
    const existe = await semestreRepo.findOne({ where: { nombreSemestre } });
    if (!existe) {
      await semestreRepo.save(semestreRepo.create({ nombreSemestre }));
      console.log(`✅ Semestre creado: ${nombreSemestre}`);
    } else {
      console.log(`⚠️  Semestre ya existe: ${nombreSemestre} (omitido)`);
    }
  }

  // ── 3. Usuarios de prueba ───────────────────────────────────
  const usuarioRepo = dataSource.getRepository(Usuario);

  const usuariosSeed = [
    {
      correoInstitucional: 'director@uatf.edu.bo',
      password: 'Director123',
      nombreCompleto: 'Carlos Mendoza',
      rol: NombreRol.DIRECTOR,
    },
    {
      correoInstitucional: 'secretaria@uatf.edu.bo',
      password: 'Secretaria123',
      nombreCompleto: 'Ana Flores',
      rol: NombreRol.SECRETARIA,
    },
    {
      correoInstitucional: 'estudiante@uatf.edu.bo',
      password: 'Estudiante123',
      nombreCompleto: 'Maria Quispe',
      rol: NombreRol.ESTUDIANTE,
    },
  ];

  for (const u of usuariosSeed) {
    const existe = await usuarioRepo.findOne({ where: { correoInstitucional: u.correoInstitucional } });
    if (existe) {
      console.log(`⚠️  Usuario ya existe: ${u.correoInstitucional} (omitido)`);
      continue;
    }

    const contraseniaHash = await bcrypt.hash(u.password, 10);
    const nuevoUsuario = usuarioRepo.create({
      correoInstitucional: u.correoInstitucional,
      contraseniaHash,
      nombreCompleto: u.nombreCompleto,
      rol: rolesMap.get(u.rol),
      activo: true,
    });

    await usuarioRepo.save(nuevoUsuario);
    console.log(`✅ Usuario creado: ${u.correoInstitucional} (${u.rol}) - password: ${u.password}`);
  }

  // ── 4. Eventos del Calendario Académico 2026 ─────────────────
  console.log('\n📅 Cargando eventos del Calendario Académico 2026...');
  await seedCalendario(dataSource);

  await dataSource.destroy();
  console.log('\n🌱 Seed completado.');
}

seed().catch((err) => {
  console.error('❌ Error al ejecutar el seed:', err);
  process.exit(1);
});
