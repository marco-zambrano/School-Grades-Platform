/**
 * Configuración curricular tomada del libro de Excel original
 * (hojas DATOS, TRIMESTRE_I/II/III, ACOMPAÑAMIENTO 1/2/3 T y REPORTE_*).
 */

export const SUBNIVELES = ["BASICA_ELEMENTAL", "BASICA_MEDIA"] as const;

export type Subnivel = (typeof SUBNIVELES)[number];

export const SUBNIVEL_LABELS: Record<Subnivel, string> = {
  BASICA_ELEMENTAL: "Básica elemental",
  BASICA_MEDIA: "Básica media",
};

export const SUBNIVEL_HINTS: Record<Subnivel, string> = {
  BASICA_ELEMENTAL:
    "Segundo a cuarto grado. La nota es el promedio simple de todos los insumos y se informa con letras (A+ a E-).",
  BASICA_MEDIA:
    "Quinto a séptimo grado. La nota combina aportes al 70% y evaluación al 30%, y se informa con números.",
};

/** Grados que la hoja DATOS asigna a cada subnivel. */
export const GRADES_BY_SUBNIVEL: Record<Subnivel, string[]> = {
  BASICA_ELEMENTAL: ["SEGUNDO", "TERCERO", "CUARTO"],
  BASICA_MEDIA: ["QUINTO", "SEXTO", "SÉPTIMO"],
};

export function isSubnivel(value: string): value is Subnivel {
  return (SUBNIVELES as readonly string[]).includes(value);
}

export function subnivelForGrade(gradeLabel: string): Subnivel | null {
  const normalized = gradeLabel.trim().toUpperCase();
  for (const subnivel of SUBNIVELES) {
    if (GRADES_BY_SUBNIVEL[subnivel].includes(normalized)) return subnivel;
  }
  return null;
}

/** Grado al que se promueve, como en 'CERTIFICADO DE PROMOCIÓN'!C45. */
export function nextGradeLabel(gradeLabel: string): string {
  const order = ["SEGUNDO", "TERCERO", "CUARTO", "QUINTO", "SEXTO", "SÉPTIMO"];
  const index = order.indexOf(gradeLabel.trim().toUpperCase());
  if (index === -1) return "";
  return order[index + 1] ?? "OCTAVO";
}

/**
 * Las siete asignaturas con nota cuantitativa, en el orden en que aparecen
 * en la hoja de reporte. `minAportes` es el mínimo que exige cada encabezado
 * de TRIMESTRE_I (“MÍNIMO n APORTES”).
 */
export const SUBJECTS = [
  { code: "LENGUA", name: "Lengua y Literatura", short: "Lengua", minAportes: 9 },
  { code: "MATEMATICA", name: "Matemática", short: "Matemática", minAportes: 9 },
  { code: "CIENCIAS", name: "Ciencias Naturales", short: "Ciencias", minAportes: 5 },
  { code: "SOCIALES", name: "Estudios Sociales", short: "Sociales", minAportes: 5 },
  { code: "INGLES", name: "Inglés", short: "Inglés", minAportes: 3 },
  { code: "ECA", name: "Educación Cultural y Artística", short: "ECA", minAportes: 3 },
  { code: "ED_FISICA", name: "Educación Física", short: "Ed. Física", minAportes: 3 },
] as const;

export type SubjectCode = (typeof SUBJECTS)[number]["code"];

export function subjectName(code: string): string {
  return SUBJECTS.find((s) => s.code === code)?.name ?? code;
}

export function subjectShortName(code: string): string {
  return SUBJECTS.find((s) => s.code === code)?.short ?? code;
}

export function subjectMinAportes(code: string): number {
  return SUBJECTS.find((s) => s.code === code)?.minAportes ?? 3;
}

export function isSubjectCode(value: string): value is SubjectCode {
  return SUBJECTS.some((s) => s.code === value);
}

export const TRIMESTERS = [1, 2, 3] as const;

export function trimesterLabel(n: number): string {
  if (n === 1) return "1.er trimestre";
  if (n === 2) return "2.º trimestre";
  return "3.er trimestre";
}

export function trimesterOrdinal(n: number): string {
  if (n === 1) return "PRIMER";
  if (n === 2) return "SEGUNDO";
  return "TERCER";
}

export const ACTIVITY_TYPES = {
  INDIVIDUAL: "INDIVIDUAL",
  GRUPAL: "GRUPAL",
  PROYECTO: "PROYECTO",
  SUMATIVA: "SUMATIVA",
  /** Columna T: evaluación de mejora directa, cuando la sumativa llega a 7. */
  REFUERZO_DIRECTA: "REFUERZO_DIRECTA",
  /** Columna U: calificación del refuerzo, cuando la sumativa baja de 7. */
  REFUERZO_CALIFICACION: "REFUERZO_CALIFICACION",
  /** Columna V: evaluación supletoria. */
  REFUERZO_SUPLETORIA: "REFUERZO_SUPLETORIA",
} as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[keyof typeof ACTIVITY_TYPES];

export const APORTE_TYPES: ActivityType[] = [
  ACTIVITY_TYPES.INDIVIDUAL,
  ACTIVITY_TYPES.GRUPAL,
];

export const REFUERZO_TYPES: ActivityType[] = [
  ACTIVITY_TYPES.REFUERZO_DIRECTA,
  ACTIVITY_TYPES.REFUERZO_CALIFICACION,
  ACTIVITY_TYPES.REFUERZO_SUPLETORIA,
];

/** Actividades que todo estudiante debe tener: aportes, proyecto y sumativa. */
export function trimesterInputs<T extends { type: string }>(activities: T[]): T[] {
  return activities.filter(
    (activity) => !(REFUERZO_TYPES as string[]).includes(activity.type),
  );
}

export const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  INDIVIDUAL: "Individual",
  GRUPAL: "Grupal",
  PROYECTO: "Proyecto interdisciplinar",
  SUMATIVA: "Evaluación sumativa",
  REFUERZO_DIRECTA: "Evaluación de mejora",
  REFUERZO_CALIFICACION: "Calificación del refuerzo",
  REFUERZO_SUPLETORIA: "Evaluación supletoria",
};

export function activityTypeLabel(type: string): string {
  return ACTIVITY_TYPE_LABELS[type] ?? type.replaceAll("_", " ").toLowerCase();
}

export const DEFAULT_APORTE_ACTIVITIES: { type: ActivityType; name: string }[] = [
  { type: ACTIVITY_TYPES.INDIVIDUAL, name: "Cuaderno" },
  { type: ACTIVITY_TYPES.INDIVIDUAL, name: "Lección escrita" },
  { type: ACTIVITY_TYPES.INDIVIDUAL, name: "Tareas" },
  { type: ACTIVITY_TYPES.INDIVIDUAL, name: "Taller" },
  { type: ACTIVITY_TYPES.GRUPAL, name: "Exposición grupal" },
  { type: ACTIVITY_TYPES.GRUPAL, name: "Trabajo grupal" },
];

export const FIXED_ACTIVITIES: { type: ActivityType; name: string; sortOrder: number }[] = [
  { type: ACTIVITY_TYPES.PROYECTO, name: "Proyecto interdisciplinar", sortOrder: 100 },
  { type: ACTIVITY_TYPES.SUMATIVA, name: "Evaluación sumativa", sortOrder: 101 },
  { type: ACTIVITY_TYPES.REFUERZO_DIRECTA, name: "Evaluación de mejora", sortOrder: 200 },
  { type: ACTIVITY_TYPES.REFUERZO_CALIFICACION, name: "Calificación del refuerzo", sortOrder: 201 },
  { type: ACTIVITY_TYPES.REFUERZO_SUPLETORIA, name: "Evaluación supletoria", sortOrder: 202 },
];

/**
 * Habilidades de 'CÍVICA Y ACOMPAÑAMIENTO INTEGRAL EN EL AULA', agrupadas
 * como en la fila 3 de la hoja ACOMPAÑAMIENTO.
 */
export const SKILLS = [
  { field: "autoconocimiento", name: "Autoconocimiento", group: "Cognitivas" },
  { field: "pensamientoCritico", name: "Pensamiento crítico", group: "Cognitivas" },
  { field: "tomaDecisiones", name: "Toma de decisiones", group: "Cognitivas" },
  { field: "pensamientoCreativo", name: "Pensamiento creativo", group: "Cognitivas" },
  { field: "trabajoEquipo", name: "Trabajo en equipo", group: "Sociales" },
  { field: "empatia", name: "Empatía", group: "Sociales" },
  { field: "relacionesInterpersonales", name: "Relaciones interpersonales", group: "Sociales" },
  { field: "manejoConflictos", name: "Manejo de conflictos", group: "Sociales" },
  { field: "manejoEmociones", name: "Manejo de emociones y sentimientos", group: "Emocionales" },
] as const;

export type SkillField = (typeof SKILLS)[number]["field"];

/** Las cuatro habilidades sociales (I:L) que generan el comportamiento descriptivo. */
export const SOCIAL_SKILL_FIELDS: SkillField[] = [
  "trabajoEquipo",
  "empatia",
  "relacionesInterpersonales",
  "manejoConflictos",
];

export const SKILL_MARKS = ["S", "F", "O", "N"] as const;

export type SkillMark = (typeof SKILL_MARKS)[number];

export const SKILL_MARK_LABELS: Record<SkillMark, string> = {
  S: "Siempre",
  F: "Frecuentemente",
  O: "Ocasionalmente",
  N: "Nunca",
};

export const SKILL_MARK_VALUES: Record<SkillMark, number> = { S: 4, F: 3, O: 2, N: 1 };

export function isSkillMark(value: string): value is SkillMark {
  return (SKILL_MARKS as readonly string[]).includes(value);
}

/** Escala cualitativa A+ … E- usada por básica elemental y las asignaturas cualitativas. */
export const LETTER_GRADES = [
  "A+",
  "A-",
  "B+",
  "B-",
  "C+",
  "C-",
  "D+",
  "D-",
  "E+",
  "E-",
] as const;

export type LetterGrade = (typeof LETTER_GRADES)[number];

export function isLetterGrade(value: string): value is LetterGrade {
  return (LETTER_GRADES as readonly string[]).includes(value);
}

/** "SÉPTIMO" → "Séptimo". Un grado escrito a mano se deja como está. */
export function gradeName(gradeLabel: string): string {
  if (gradeLabel !== gradeLabel.toUpperCase()) return gradeLabel;
  return gradeLabel.charAt(0) + gradeLabel.slice(1).toLowerCase();
}

export function courseTitle(gradeLabel: string, parallel: string, yearLabel: string) {
  return `${courseShortTitle(gradeLabel, parallel)}, año lectivo ${yearLabel}`;
}

export function courseShortTitle(gradeLabel: string, parallel: string) {
  return `${gradeName(gradeLabel)} ${parallel}`;
}
