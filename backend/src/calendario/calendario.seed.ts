import { DataSource } from 'typeorm';
import { EventoCalendario, CategoriaEvento } from './entities/evento-calendario.entity';

/**
 * Registros extraídos de CALENDARIO_INTERNO_GESTIÓN_2026.xlsx
 * Carrera de Ingeniería Informática — UATF, Facultad de Ciencias Puras
 * Gestión 2026 (inicio 23/02/2026 — fin 11/12/2026)
 *
 * Criterio `generaAviso`:
 *   - true  → el cron job publica un Aviso automático el día de inicio
 *   - false → aparece solo en el calendario visual (no genera ruido innecesario)
 * Los eventos de interés directo para el estudiante llevan generaAviso=true.
 */
export const EVENTOS_CALENDARIO_2026: Omit<EventoCalendario, 'idEvento'>[] = [
  // ── RECESOS ─────────────────────────────────────────────────────
  {
    titulo: '🎓 Inicio de la Gestión Académica 2026',
    descripcion: 'Inicio oficial de actividades académicas del semestre 1/2026 de la Carrera de Ingeniería Informática.',
    fechaInicio: '2026-02-23',
    fechaFin: '2026-02-23',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dirección de Carrera',
  },
  {
    titulo: '❄️ Receso de Invierno',
    descripcion: 'Receso de invierno de la gestión 2026. No hay actividades académicas en este período.',
    fechaInicio: '2026-07-13',
    fechaFin: '2026-07-24',
    categoria: CategoriaEvento.RECESO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'DSA',
  },
  {
    titulo: '🏁 Fin de la Gestión Académica 2026',
    descripcion: 'Finalización oficial de las actividades académicas y administrativas de la gestión 2026.',
    fechaInicio: '2026-12-11',
    fechaFin: '2026-12-11',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dirección de Carrera',
  },
  {
    titulo: '🎄 Receso de Fin de Gestión',
    descripcion: 'Receso institucional de fin de gestión 2026.',
    fechaInicio: '2026-12-21',
    fechaFin: '2027-01-01',
    categoria: CategoriaEvento.RECESO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'DSA',
  },

  // ── CALIFICACIONES SEMESTRE 1/2026 ───────────────────────────────
  {
    titulo: '📝 Entrega de Calificaciones — 1er Parcial (Sem. 1/2026)',
    descripcion: 'Período de entrega e inserción de calificaciones del primer parcial del Semestre 1/2026 al sistema.',
    fechaInicio: '2026-03-30',
    fechaFin: '2026-04-30',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Docentes',
  },
  {
    titulo: '📝 Entrega de Calificaciones — 2do Parcial (Sem. 1/2026)',
    descripcion: 'Período de entrega e inserción de calificaciones del segundo parcial del Semestre 1/2026 al sistema.',
    fechaInicio: '2026-05-25',
    fechaFin: '2026-06-19',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Docentes',
  },
  {
    titulo: '📝 Entrega de Calificaciones — 3er Parcial (Sem. 1/2026)',
    descripcion: 'Período de entrega e inserción de calificaciones del tercer parcial del Semestre 1/2026 al sistema.',
    fechaInicio: '2026-07-01',
    fechaFin: '2026-07-03',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Docentes',
  },
  {
    titulo: '📝 Entrega de Calificaciones Finales y 2da Instancia (Sem. 1/2026)',
    descripcion: 'Fecha límite para la entrega de calificaciones finales y segunda instancia del Semestre 1/2026.',
    fechaInicio: '2026-07-06',
    fechaFin: '2026-07-06',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Docentes',
  },

  // ── CALIFICACIONES SEMESTRE 2/2026 ───────────────────────────────
  {
    titulo: '📝 Entrega de Calificaciones — 1er Parcial (Sem. 2/2026)',
    descripcion: 'Período de entrega e inserción de calificaciones del primer parcial del Semestre 2/2026.',
    fechaInicio: '2026-08-24',
    fechaFin: '2026-08-31',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Docentes',
  },
  {
    titulo: '📝 Entrega de Calificaciones — 2do Parcial (Sem. 2/2026)',
    descripcion: 'Período de entrega e inserción de calificaciones del segundo parcial del Semestre 2/2026.',
    fechaInicio: '2026-09-21',
    fechaFin: '2026-09-30',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Docentes',
  },
  {
    titulo: '📝 Entrega de Calificaciones — 3er Parcial (Sem. 2/2026)',
    descripcion: 'Período de entrega e inserción de calificaciones del tercer parcial del Semestre 2/2026.',
    fechaInicio: '2026-10-30',
    fechaFin: '2026-11-13',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Docentes',
  },
  {
    titulo: '📝 Entrega de Calificaciones Finales y 2da Instancia (Sem. 2/2026)',
    descripcion: 'Fecha límite para la entrega de calificaciones finales y segunda instancia del Semestre 2/2026.',
    fechaInicio: '2026-12-07',
    fechaFin: '2026-12-07',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Docentes',
  },

  // ── EXÁMENES DE MESA Y CURSO DE VERANO ──────────────────────────
  {
    titulo: '📋 Examen de Mesa — 1er Semestre/Anual',
    descripcion: 'Período de exámenes de mesa correspondiente al 1er semestre/anual. Permite nivelar y/o adelantar asignaturas.',
    fechaInicio: '2026-02-11',
    fechaFin: '2026-02-13',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dirección de Carrera',
  },
  {
    titulo: '📋 Examen de Mesa — 2do Semestre',
    descripcion: 'Período de exámenes de mesa correspondiente al 2do semestre. Permite nivelar y/o adelantar asignaturas.',
    fechaInicio: '2026-08-03',
    fechaFin: '2026-08-14',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dirección de Carrera',
  },
  {
    titulo: '☀️ Curso de Verano',
    descripcion: 'Período de curso de verano para nivelación y/o adelanto de asignaturas.',
    fechaInicio: '2026-07-27',
    fechaFin: '2026-08-14',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dirección de Carrera',
  },

  // ── DEFENSAS Y COLACIÓN ──────────────────────────────────────────
  {
    titulo: '🎓 Período de Defensas de Grado — Semestre 1/2026',
    descripcion: 'Período habilitado para defensas de trabajo de grado del semestre 1/2026.',
    fechaInicio: '2026-01-05',
    fechaFin: '2026-06-30',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: false, // muy largo, solo visible en calendario
    avisoPublicado: false,
    responsable: 'Dirección de Carrera / Decanatura',
  },
  {
    titulo: '🎓 Período de Defensas de Grado — Semestre 2/2026',
    descripcion: 'Período habilitado para defensas de trabajo de grado del semestre 2/2026.',
    fechaInicio: '2026-07-27',
    fechaFin: '2026-11-30',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: false,
    avisoPublicado: false,
    responsable: 'Dirección de Carrera / Decanatura',
  },
  {
    titulo: '🏅 Acto de Colación — Semestre 1/2026',
    descripcion: 'Acto de colación para universitarios que culminaron sus estudios durante el semestre 1/2026.',
    fechaInicio: '2026-07-01',
    fechaFin: '2026-07-10',
    categoria: CategoriaEvento.EXTENSION,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Comisión Académica / Decanatura',
  },
  {
    titulo: '🏅 Acto de Colación — Semestre 2/2026',
    descripcion: 'Acto de colación para universitarios que culminaron sus estudios durante el semestre 2/2026.',
    fechaInicio: '2026-12-01',
    fechaFin: '2026-12-04',
    categoria: CategoriaEvento.EXTENSION,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Comisión Académica / Decanatura',
  },

  // ── HORARIOS Y PLANES DE CLASE ───────────────────────────────────
  {
    titulo: '📅 Publicación de Horarios — Semestre 1/2026',
    descripcion: 'Elaboración y publicación de horarios individuales de la carrera según plan de estudios para el Semestre 1/2026.',
    fechaInicio: '2026-01-19',
    fechaFin: '2026-02-20',
    categoria: CategoriaEvento.ADMINISTRATIVO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Comisión Horarios',
  },
  {
    titulo: '📅 Publicación de Horarios — Semestre 2/2026',
    descripcion: 'Elaboración y publicación de horarios individuales de la carrera según plan de estudios para el Semestre 2/2026.',
    fechaInicio: '2026-07-10',
    fechaFin: '2026-07-27',
    categoria: CategoriaEvento.ADMINISTRATIVO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Comisión Horarios',
  },

  // ── ADMISIÓN / PSA ───────────────────────────────────────────────
  {
    titulo: '📋 Admisión Especial 1/2026',
    descripcion: 'Período de admisión especial para el Semestre 1/2026. Los interesados deben presentarse en Dirección de Carrera.',
    fechaInicio: '2025-12-01',
    fechaFin: '2026-01-16',
    categoria: CategoriaEvento.ADMINISTRATIVO,
    generaAviso: false,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Docente asignado / DSA',
  },
  {
    titulo: '📋 PSA 2/2026 (1ra convocatoria)',
    descripcion: 'Primera Prueba de Suficiencia Académica del semestre 2/2026.',
    fechaInicio: '2026-12-17',
    fechaFin: '2026-12-17',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera, Docente Responsable / DSA',
  },
  {
    titulo: '📋 PSA 2/2026 (3ra convocatoria)',
    descripcion: 'Tercera Prueba de Suficiencia Académica del semestre 2/2026.',
    fechaInicio: '2026-02-02',
    fechaFin: '2026-02-19',
    categoria: CategoriaEvento.ACADEMICO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera, Docente Responsable / DSA',
  },
  {
    titulo: '📋 Admisión Especial 2/2026',
    descripcion: 'Período de admisión especial para el Semestre 2/2026.',
    fechaInicio: '2026-06-01',
    fechaFin: '2026-07-31',
    categoria: CategoriaEvento.ADMINISTRATIVO,
    generaAviso: false,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera, Docente Responsable / DSA',
  },

  // ── EXTENSIÓN Y EVENTOS ──────────────────────────────────────────
  {
    titulo: '🎂 Aniversario de la Carrera de Ingeniería Informática',
    descripcion: 'Celebración del aniversario de fundación de la Carrera (17 de julio, 1991). Actividades académicas, acto central, competencias de programación, deportivos y cofraternización.',
    fechaInicio: '2026-06-15',
    fechaFin: '2026-06-19',
    categoria: CategoriaEvento.EXTENSION,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera, Centro de Estudiantes, Centro de Docentes',
  },
  {
    titulo: '🏛️ Expo Feria Académica y Cultural',
    descripcion: 'Expo Feria Académica–Cultural de la Carrera. Difusión de la oferta académica a bachilleres e interesados.',
    fechaInicio: '2026-10-23',
    fechaFin: '2026-10-27',
    categoria: CategoriaEvento.EXTENSION,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera, Comisión Docente-Estudiantil / DSA',
  },
  {
    titulo: '🔬 Congreso / Capacitación en Tecnologías Emergentes',
    descripcion: 'Congreso de capacitación a docentes y estudiantes en tecnologías emergentes del mercado.',
    fechaInicio: '2026-10-01',
    fechaFin: '2026-10-30',
    categoria: CategoriaEvento.EXTENSION,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera, Centro de Estudiantes, Centro de Docentes / DAF',
  },
  {
    titulo: '💡 Curso Google — Herramientas de Google (GEG Bolivia)',
    descripcion: 'Curso de capacitación en las nuevas herramientas de Google para docentes, estudiantes y público interesado. Organizado con GEG Bolivia.',
    fechaInicio: '2026-03-27',
    fechaFin: '2026-03-28',
    categoria: CategoriaEvento.EXTENSION,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera, Centro de Estudiantes, GEG Bolivia',
  },

  // ── BECAS ESTUDIANTILES ──────────────────────────────────────────
  {
    titulo: '📢 Convocatoria Beca Auxiliar de Docencia',
    descripcion: 'Apertura de convocatoria para la Beca Auxiliar de Docencia. Refuerza y apoya el proceso de enseñanza-aprendizaje.',
    fechaInicio: '2026-01-20',
    fechaFin: '2026-01-06',
    categoria: CategoriaEvento.ADMINISTRATIVO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Comisión Docente-Estudiantil / DSA',
  },
  {
    titulo: '🍽️ Convocatoria Beca de Alimentación',
    descripcion: 'Apertura de convocatoria para Beca de Alimentación. Apoyo socioeconómico para elevar el rendimiento académico.',
    fechaInicio: '2026-01-12',
    fechaFin: null,
    categoria: CategoriaEvento.ADMINISTRATIVO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dir. de Carrera y Comisión Docente-Estudiantil / Bienestar Universitario',
  },

  // ── INVESTIGACIÓN ────────────────────────────────────────────────
  {
    titulo: '🔎 Feria Investigativa DICYT — Semestre 1/2026',
    descripcion: 'Planificación y participación en la Feria Investigativa de Unidades Facultativas organizada por DICYT.',
    fechaInicio: '2026-03-02',
    fechaFin: '2026-03-13',
    categoria: CategoriaEvento.INVESTIGACION,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Según calendario DICYT',
  },
  {
    titulo: '🔎 Feria Investigativa DICYT — Semestre 2/2026',
    descripcion: 'Planificación y participación en la Feria Investigativa de Unidades Facultativas organizada por DICYT.',
    fechaInicio: '2026-08-03',
    fechaFin: '2026-08-14',
    categoria: CategoriaEvento.INVESTIGACION,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Según calendario DICYT',
  },

  // ── POSGRADO ─────────────────────────────────────────────────────
  {
    titulo: '📚 Difusión Oferta de Posgrado',
    descripcion: 'Difusión de la oferta académica de Diplomado y/o Especialidad de la Carrera para la gestión 2026.',
    fechaInicio: '2026-02-02',
    fechaFin: '2026-02-06',
    categoria: CategoriaEvento.POSGRADO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dirección de Carrera / Postgrado',
  },
  {
    titulo: '📚 Inicio de Clases — Diplomado/Especialidad',
    descripcion: 'Inicio de clases del Diplomado y/o Especialidad ofertado por la Carrera en el Semestre 2/2026.',
    fechaInicio: '2026-08-03',
    fechaFin: null,
    categoria: CategoriaEvento.POSGRADO,
    generaAviso: true,
    avisoPublicado: false,
    responsable: 'Dirección de Carrera / Postgrado',
  },
];

export async function seedCalendario(dataSource: DataSource): Promise<void> {
  const repo = dataSource.getRepository(EventoCalendario);

  for (const evento of EVENTOS_CALENDARIO_2026) {
    const existe = await repo.findOne({ where: { titulo: evento.titulo } });
    if (existe) {
      console.log(`⚠️  Evento ya existe: "${evento.titulo}" (omitido)`);
      continue;
    }
    await repo.save(repo.create(evento));
    console.log(`✅ Evento calendario creado: "${evento.titulo}"`);
  }
}
