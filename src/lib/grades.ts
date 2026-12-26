/**
 * Motor de cálculo. Cada función indica la celda del Excel original que
 * reproduce, para poder auditar los resultados contra el libro del docente.
 */
import {
  ACTIVITY_TYPES,
  APORTE_TYPES,
  LETTER_GRADES,
  SKILL_MARK_VALUES,
  SOCIAL_SKILL_FIELDS,
  SKILLS,
  type LetterGrade,
  type SkillField,
  type SkillMark,
  type Subnivel,
  subjectMinAportes,
} from "./subjects";

/** Nota mínima para no entrar en refuerzo académico. */
export const PASSING_GRADE = 7;

export type ActivityScore = {
  type: string;
  value: number | null;
};

/** Quita el error de coma flotante: 819.9999999999999 → 820. */
function cleanFloat(n: number): number {
  return Number(n.toPrecision(12));
}

/** ROUNDDOWN(n, 2): trunca, no redondea. */
export function roundDown2(n: number): number {
  return Math.trunc(cleanFloat(n * 100)) / 100;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** AVERAGE de Excel: las celdas vacías no cuentan. */
function meanOfPresent(values: (number | null)[]): number | null {
  return mean(values.filter((v): v is number => v !== null));
}

export function parseGradeInput(
  raw: string,
): { ok: true; value: number | null } | { ok: false; error: string } {
  const trimmed = raw.trim().replace(",", ".");
  if (trimmed === "") return { ok: true, value: null };
  const n = Number(trimmed);
  if (!Number.isFinite(n)) {
    return { ok: false, error: "Escriba un número entre 0 y 10." };
  }
  if (n < 0 || n > 10) {
    return { ok: false, error: "La nota debe estar entre 0 y 10." };
  }
  return { ok: true, value: round2(n) };
}

function scoreOf(activities: ActivityScore[], type: string): number | null {
  return activities.find((a) => a.type === type)?.value ?? null;
}

export function aportesScores(activities: ActivityScore[]): number[] {
  return activities
    .filter((a) => APORTE_TYPES.includes(a.type as (typeof APORTE_TYPES)[number]))
    .map((a) => a.value)
    .filter((v): v is number => v !== null);
}

/** Columna O: ROUNDDOWN(AVERAGE(aportes),2) * 0,7 */
export function computeAportes70(activities: ActivityScore[]): number | null {
  const m = mean(aportesScores(activities));
  if (m === null) return null;
  return roundDown2(m) * 0.7;
}

/**
 * Columna W, “promedio final evaluación sumativa”: aplica el refuerzo.
 * Si la sumativa alcanza 7 se promedia con la evaluación de mejora; si no,
 * con la calificación del refuerzo y la supletoria. Nunca baja la nota.
 */
export function computeSumativaFinal(
  activities: ActivityScore[],
  subnivel: Subnivel,
): number | null {
  const sumativa = scoreOf(activities, ACTIVITY_TYPES.SUMATIVA);
  if (sumativa === null) return null;
  if (subnivel === "BASICA_ELEMENTAL") return sumativa;

  const refuerzo =
    sumativa >= PASSING_GRADE
      ? [scoreOf(activities, ACTIVITY_TYPES.REFUERZO_DIRECTA)]
      : [
          scoreOf(activities, ACTIVITY_TYPES.REFUERZO_CALIFICACION),
          scoreOf(activities, ACTIVITY_TYPES.REFUERZO_SUPLETORIA),
        ];

  const m = meanOfPresent([sumativa, ...refuerzo]);
  if (m === null) return sumativa;
  const recovered = roundDown2(m);
  return recovered > sumativa ? recovered : sumativa;
}

/** Columna R: AVERAGE(proyecto, sumativa final o sumativa) * 0,3 */
export function computeEval30(
  activities: ActivityScore[],
  subnivel: Subnivel = "BASICA_MEDIA",
): number | null {
  const proyecto = scoreOf(activities, ACTIVITY_TYPES.PROYECTO);
  const sumativa = scoreOf(activities, ACTIVITY_TYPES.SUMATIVA);
  const final = computeSumativaFinal(activities, subnivel);
  const paired =
    final !== null && sumativa !== null && final > sumativa ? final : sumativa;
  const m = meanOfPresent([proyecto, paired]);
  if (m === null) return null;
  return m * 0.3;
}

/**
 * Columna S, promedio de asignatura.
 * Básica media: aportes 70% + evaluación 30%, y exige ambas partes.
 * Básica elemental: promedio simple de todos los insumos.
 */
export function computeSubjectAverage(
  activities: ActivityScore[],
  subnivel: Subnivel,
): number | null {
  if (subnivel === "BASICA_ELEMENTAL") {
    const m = meanOfPresent([
      ...aportesScores(activities),
      scoreOf(activities, ACTIVITY_TYPES.PROYECTO),
      scoreOf(activities, ACTIVITY_TYPES.SUMATIVA),
    ]);
    return m === null ? null : roundDown2(m);
  }
  const aportes70 = computeAportes70(activities);
  const eval30 = computeEval30(activities, subnivel);
  if (aportes70 === null || eval30 === null) return null;
  return cleanFloat(aportes70 + eval30);
}

/** Columna EL: ROUNDDOWN(AVERAGE(promedios de asignatura),2) */
export function computeTrimesterAverage(
  subjectAverages: (number | null)[],
): number | null {
  const m = meanOfPresent(subjectAverages);
  return m === null ? null : roundDown2(m);
}

/** Promedio anual por asignatura: ROUNDDOWN(AVERAGE(T1,T2,T3),2) */
export function computeAnnualAverage(
  trimesterAverages: (number | null)[],
): number | null {
  const m = meanOfPresent(trimesterAverages);
  return m === null ? null : roundDown2(m);
}

/** Escala cualitativa: ROUND(nota,0) → A+ … E- */
export function letterFromScore(value: number | null): LetterGrade | null {
  if (value === null) return null;
  const rounded = Math.round(value);
  if (rounded < 1 || rounded > 10) return null;
  return LETTER_GRADES[10 - rounded];
}

export function scoreFromLetter(letter: string | null): number | null {
  if (!letter) return null;
  const index = (LETTER_GRADES as readonly string[]).indexOf(letter);
  return index === -1 ? null : 10 - index;
}

/** Equivalencia cualitativa a partir de la letra (REPORTE_BASICA_MEDIA!G11). */
export function equivalenciaFromLetter(letter: string | null): string {
  if (!letter) return "";
  if (letter.startsWith("A")) return "Domina los aprendizajes";
  if (letter.startsWith("B")) return "Alcanza los aprendizajes";
  if (letter.startsWith("C")) return "Está próximo a alcanzar los aprendizajes";
  return "No alcanza los aprendizajes requeridos";
}

/**
 * Equivalencia que se imprime en la libreta (REPORTE_BASICA_MEDIA!F11).
 * Básica media lee el número; básica elemental lee la letra.
 */
export function reportEquivalencia(
  value: number | null,
  subnivel: Subnivel,
): string {
  if (value === null) return "";
  if (subnivel === "BASICA_ELEMENTAL") {
    const letter = letterFromScore(value);
    if (!letter) return "";
    if (letter === "A+" || letter === "A-" || letter === "B+") {
      return "Aprendizaje alcanzado";
    }
    if (letter === "B-" || letter === "C+" || letter === "C-") {
      return "Aprendizaje en proceso de desarrollo";
    }
    return "Destreza o aprendizaje iniciado";
  }
  if (value >= 8) return "Aprendizaje alcanzado";
  if (value >= 5) return "Aprendizaje en proceso de desarrollo";
  return "Aprendizaje iniciado";
}

/** Equivalencia de una asignatura cualitativa ya expresada en letra. */
export function letterEquivalencia(letter: string | null): string {
  if (!letter) return "";
  if (letter === "A+" || letter === "A-" || letter === "B+") {
    return "Aprendizaje alcanzado";
  }
  if (letter === "B-" || letter === "C+" || letter === "C-") {
    return "Aprendizaje en proceso de desarrollo";
  }
  return "Destreza o aprendizaje iniciado";
}

export function isInDifficulty(average: number | null): boolean {
  return average !== null && average < PASSING_GRADE;
}

export function aportesCount(activities: { type: string }[]): number {
  return activities.filter((a) =>
    APORTE_TYPES.includes(a.type as (typeof APORTE_TYPES)[number]),
  ).length;
}

export function missingAportes(
  activities: { type: string }[],
  subjectCode: string,
): number {
  return Math.max(0, subjectMinAportes(subjectCode) - aportesCount(activities));
}

/** Nota con dos decimales y coma, como se escribe en Ecuador. */
export function formatGrade(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return value.toFixed(2).replace(".", ",");
}

/** Texto editable de una nota guardada: 8.5 → "8,5". */
export function gradeToRaw(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value).replace(".", ",");
}

/** Deja solo dígitos y una coma con dos decimales: "8.567" → "8,56". */
export function cleanGradeInput(raw: string): string {
  const [whole, ...rest] = raw.replaceAll(".", ",").replace(/[^0-9,]/g, "").split(",");
  const digits = whole.slice(0, 3);
  if (rest.length === 0) return digits;
  return `${digits || "0"},${rest.join("").slice(0, 2)}`;
}

/** Corrección probable cuando se olvida la coma: "85" → "8,5". */
export function suggestGrade(raw: string): string | null {
  if (!/^[1-9]\d{1,2}$/.test(raw) || Number(raw) <= 10) return null;
  return raw === "100" ? "10" : `${raw[0]},${raw.slice(1)}`;
}

/** Celdas copiadas de Excel: una línea por fila y un tabulador entre columnas. */
export function parsePastedCells(text: string): string[][] {
  return text
    .replace(/\r?\n$/, "")
    .split(/\r?\n/)
    .map((row) => row.split("\t").map((cell) => cell.trim()));
}

export function summarizeStudent(
  activities: ActivityScore[],
  subnivel: Subnivel = "BASICA_MEDIA",
) {
  const aportes70 = computeAportes70(activities);
  const sumativaFinal = computeSumativaFinal(activities, subnivel);
  const eval30 = computeEval30(activities, subnivel);
  const subjectAverage = computeSubjectAverage(activities, subnivel);
  return {
    aportes70,
    eval30,
    sumativaFinal,
    subjectAverage,
    /** Mantiene el nombre anterior: el promedio de asignatura ya incluye el refuerzo. */
    finalAverage: subjectAverage,
  };
}

export type SkillMarks = Partial<Record<SkillField, string | null>>;

function markValue(mark: string | null | undefined): number | null {
  if (!mark) return null;
  return SKILL_MARK_VALUES[mark as SkillMark] ?? null;
}

function countMarks(marks: SkillMarks, fields: readonly SkillField[], mark: SkillMark) {
  return fields.filter((field) => marks[field] === mark).length;
}

/** Columna N: sumatoria de las nueve habilidades (S=4, F=3, O=2, N=1). */
export function acompanamientoTotal(marks: SkillMarks): number | null {
  const values = SKILLS.map((skill) => markValue(marks[skill.field])).filter(
    (v): v is number => v !== null,
  );
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0);
}

/**
 * Columna O: letra del acompañamiento integral. Transcripción literal de la
 * cadena de IF anidados del Excel, donde el primer rango que coincide gana.
 */
export function acompanamientoLetter(marks: SkillMarks): LetterGrade | null {
  const total = acompanamientoTotal(marks);
  if (total === null) return null;
  const allFields = SKILLS.map((skill) => skill.field);

  if (total >= 8 && total <= 11) return "E-";
  if (total >= 10 && total <= 13) return "E+";
  if (total >= 12 && total <= 15) return "D-";
  if (total >= 14 && total <= 18) return "D+";
  if (total >= 17 && total <= 34) {
    if (countMarks(marks, allFields, "N") > 0) return "C-";
    if (countMarks(marks, allFields, "O") > 0) return "C+";
    if (total >= 26 && total <= 30) return "B-";
    if (total >= 29 && total <= 33) return "B+";
    if (total >= 32 && total <= 35) return "A-";
    return "A+";
  }
  if (total >= 20 && total <= 34) return "C+";
  if (total >= 26 && total <= 30) return "B-";
  if (total >= 29 && total <= 33) return "B+";
  if (total >= 32 && total <= 35) return "A-";
  if (total >= 35 && total <= 37) return "A+";
  return null;
}

/** Columna P: comportamiento descriptivo, a partir de las habilidades sociales. */
export function comportamientoDescriptivo(marks: SkillMarks): string {
  const present = SOCIAL_SKILL_FIELDS.some((field) => marks[field]);
  if (!present) return "";
  const siempre = countMarks(marks, SOCIAL_SKILL_FIELDS, "S");
  const nunca = countMarks(marks, SOCIAL_SKILL_FIELDS, "N");
  const ocasional = countMarks(marks, SOCIAL_SKILL_FIELDS, "O");
  if (siempre === SOCIAL_SKILL_FIELDS.length) {
    return "Transforma los desacuerdos en oportunidades de crecimiento y cooperación";
  }
  if (nunca === 1) {
    return "Muestra limitaciones para llegar a acuerdos y asumir compromisos";
  }
  if (nunca > 1) return "Requiere acompañamiento comportamental";
  if (ocasional > 0) {
    return "Demuestra habilidades para llegar a acuerdos y asumir compromisos";
  }
  return "Se involucra y participa en iniciativas que favorecen la convivencia pacífica";
}

/** ASISTENCIA_TUTOR!D3: días asistidos = días laborables − faltas. */
export function diasAsistidos(
  totalDays: number | null,
  faltasJustificadas: number,
  faltasInjustificadas: number,
): number | null {
  if (totalDays === null) return null;
  return Math.max(0, totalDays - faltasJustificadas - faltasInjustificadas);
}
