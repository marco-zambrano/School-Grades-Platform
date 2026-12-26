import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  acompanamientoLetter,
  acompanamientoTotal,
  comportamientoDescriptivo,
  computeAnnualAverage,
  computeAportes70,
  computeEval30,
  computeSubjectAverage,
  computeSumativaFinal,
  computeTrimesterAverage,
  diasAsistidos,
  letterEquivalencia,
  letterFromScore,
  missingAportes,
  parseGradeInput,
  parsePastedCells,
  reportEquivalencia,
  roundDown2,
  summarizeStudent,
  type ActivityScore,
  type SkillMarks,
  cleanGradeInput,
  formatGrade,
  gradeToRaw,
  suggestGrade,
} from "./grades";
import { SKILLS, SOCIAL_SKILL_FIELDS, type SkillField } from "./subjects";

/** Compara con la precisión con la que se muestra la nota. */
function approx(actual: number | null, expected: number) {
  assert.notEqual(actual, null);
  assert.equal(Math.round((actual as number) * 1000) / 1000, expected);
}

function marksAll(mark: string): SkillMarks {
  const marks: SkillMarks = {};
  for (const skill of SKILLS) marks[skill.field] = mark;
  return marks;
}

function withMarks(base: string, overrides: Partial<Record<SkillField, string>>) {
  return { ...marksAll(base), ...overrides };
}

describe("lectura de notas", () => {
  it("acepta coma decimal y rechaza fuera de 0 a 10", () => {
    assert.deepEqual(parseGradeInput("8,25"), { ok: true, value: 8.25 });
    assert.deepEqual(parseGradeInput(""), { ok: true, value: null });
    assert.equal(parseGradeInput("10.01").ok, false);
    assert.equal(parseGradeInput("-1").ok, false);
    assert.equal(parseGradeInput("ocho").ok, false);
  });

  it("trunca a dos decimales como ROUNDDOWN", () => {
    assert.equal(roundDown2(8.666666), 8.66);
    assert.equal(roundDown2(9), 9);
    assert.equal(roundDown2(6.999), 6.99);
  });

  it("no pierde una centésima por el error de coma flotante", () => {
    for (let cents = 0; cents <= 1000; cents++) {
      assert.equal(roundDown2(cents / 100), cents / 100);
    }
    assert.equal(computeTrimesterAverage([8, 8, 8, 8, 9]), 8.2);
  });
});

describe("aportes al 70%", () => {
  it("promedia los aportes, trunca y aplica el factor", () => {
    approx(
      computeAportes70([
        { type: "INDIVIDUAL", value: 8 },
        { type: "INDIVIDUAL", value: 9 },
        { type: "GRUPAL", value: 9 },
      ]),
      6.062,
    );
  });

  it("ignora las columnas que no son aportes y las vacías", () => {
    approx(
      computeAportes70([
        { type: "INDIVIDUAL", value: 10 },
        { type: "GRUPAL", value: null },
        { type: "SUMATIVA", value: 2 },
      ]),
      7,
    );
  });

  it("queda vacío si no hay ningún aporte", () => {
    assert.equal(computeAportes70([{ type: "SUMATIVA", value: 9 }]), null);
  });
});

describe("refuerzo académico", () => {
  it("con sumativa de 7 o más promedia la evaluación de mejora", () => {
    const scores: ActivityScore[] = [
      { type: "SUMATIVA", value: 8 },
      { type: "REFUERZO_DIRECTA", value: 10 },
    ];
    approx(computeSumativaFinal(scores, "BASICA_MEDIA"), 9);
  });

  it("con sumativa bajo 7 promedia refuerzo y supletoria", () => {
    const scores: ActivityScore[] = [
      { type: "SUMATIVA", value: 5 },
      { type: "REFUERZO_CALIFICACION", value: 8 },
      { type: "REFUERZO_SUPLETORIA", value: 6 },
    ];
    approx(computeSumativaFinal(scores, "BASICA_MEDIA"), 6.33);
  });

  it("nunca baja la nota de la sumativa", () => {
    const scores: ActivityScore[] = [
      { type: "SUMATIVA", value: 9 },
      { type: "REFUERZO_DIRECTA", value: 5 },
    ];
    approx(computeSumativaFinal(scores, "BASICA_MEDIA"), 9);
  });

  it("no aplica en básica elemental", () => {
    const scores: ActivityScore[] = [
      { type: "SUMATIVA", value: 5 },
      { type: "REFUERZO_CALIFICACION", value: 10 },
    ];
    approx(computeSumativaFinal(scores, "BASICA_ELEMENTAL"), 5);
  });

  it("queda vacío sin sumativa", () => {
    assert.equal(
      computeSumativaFinal([{ type: "REFUERZO_DIRECTA", value: 9 }], "BASICA_MEDIA"),
      null,
    );
  });
});

describe("evaluación al 30%", () => {
  it("promedia proyecto y sumativa", () => {
    approx(
      computeEval30([
        { type: "PROYECTO", value: 8 },
        { type: "SUMATIVA", value: 10 },
      ]),
      2.7,
    );
  });

  it("usa la nota recuperada cuando el refuerzo la mejora", () => {
    approx(
      computeEval30([
        { type: "PROYECTO", value: 8 },
        { type: "SUMATIVA", value: 6 },
        { type: "REFUERZO_CALIFICACION", value: 10 },
        { type: "REFUERZO_SUPLETORIA", value: 10 },
      ]),
      2.499,
    );
  });

  it("queda vacío si faltan las dos notas", () => {
    assert.equal(computeEval30([{ type: "PROYECTO", value: null }]), null);
  });
});

describe("promedio de asignatura", () => {
  it("en básica media suma aportes y evaluación", () => {
    const scores: ActivityScore[] = [
      { type: "INDIVIDUAL", value: 10 },
      { type: "GRUPAL", value: 10 },
      { type: "PROYECTO", value: 10 },
      { type: "SUMATIVA", value: 10 },
    ];
    approx(computeSubjectAverage(scores, "BASICA_MEDIA"), 10);
    approx(summarizeStudent(scores, "BASICA_MEDIA").finalAverage, 10);
  });

  it("en básica media un promedio exacto de 8 no cae a 7,999…", () => {
    const average = computeSubjectAverage(
      [
        { type: "INDIVIDUAL", value: 9.95 },
        { type: "PROYECTO", value: 3.4 },
        { type: "SUMATIVA", value: 3.5 },
      ],
      "BASICA_MEDIA",
    );
    assert.equal(average, 8);
    assert.equal(reportEquivalencia(average, "BASICA_MEDIA"), "Aprendizaje alcanzado");
  });

  it("en básica media exige aportes y evaluación", () => {
    assert.equal(
      computeSubjectAverage(
        [{ type: "INDIVIDUAL", value: 9 }],
        "BASICA_MEDIA",
      ),
      null,
    );
  });

  it("en básica elemental promedia todos los insumos por igual", () => {
    const scores: ActivityScore[] = [
      { type: "INDIVIDUAL", value: 7 },
      { type: "GRUPAL", value: 8 },
      { type: "PROYECTO", value: 9 },
      { type: "SUMATIVA", value: 10 },
    ];
    approx(computeSubjectAverage(scores, "BASICA_ELEMENTAL"), 8.5);
  });

  it("en básica elemental calcula con lo que haya", () => {
    approx(
      computeSubjectAverage(
        [
          { type: "INDIVIDUAL", value: 8 },
          { type: "INDIVIDUAL", value: 9 },
          { type: "SUMATIVA", value: null },
        ],
        "BASICA_ELEMENTAL",
      ),
      8.5,
    );
  });
});

describe("promedios de trimestre y de año", () => {
  it("promedia las asignaturas con nota y trunca", () => {
    approx(computeTrimesterAverage([9, 8, 9, null]), 8.66);
  });

  it("promedia los tres trimestres", () => {
    approx(computeAnnualAverage([8.5, 9, 7.25]), 8.25);
  });

  it("queda vacío sin ninguna nota", () => {
    assert.equal(computeTrimesterAverage([null, null]), null);
    assert.equal(computeAnnualAverage([null]), null);
  });
});

describe("escala cualitativa y equivalencias", () => {
  it("convierte la nota a letra redondeando", () => {
    assert.equal(letterFromScore(9.6), "A+");
    assert.equal(letterFromScore(8.4), "B+");
    assert.equal(letterFromScore(6.5), "B-");
    assert.equal(letterFromScore(1), "E-");
    assert.equal(letterFromScore(null), null);
  });

  it("da la equivalencia numérica de básica media", () => {
    assert.equal(reportEquivalencia(9, "BASICA_MEDIA"), "Aprendizaje alcanzado");
    assert.equal(
      reportEquivalencia(6.5, "BASICA_MEDIA"),
      "Aprendizaje en proceso de desarrollo",
    );
    assert.equal(reportEquivalencia(4, "BASICA_MEDIA"), "Aprendizaje iniciado");
    assert.equal(reportEquivalencia(null, "BASICA_MEDIA"), "");
  });

  it("da la equivalencia por letra de básica elemental", () => {
    assert.equal(
      reportEquivalencia(8, "BASICA_ELEMENTAL"),
      "Aprendizaje alcanzado",
    );
    assert.equal(
      reportEquivalencia(5.4, "BASICA_ELEMENTAL"),
      "Aprendizaje en proceso de desarrollo",
    );
    assert.equal(
      reportEquivalencia(3, "BASICA_ELEMENTAL"),
      "Destreza o aprendizaje iniciado",
    );
  });

  it("describe el dominio de aprendizajes por letra", () => {
    assert.equal(letterEquivalencia("A-"), "Aprendizaje alcanzado");
    assert.equal(
      letterEquivalencia("C+"),
      "Aprendizaje en proceso de desarrollo",
    );
    assert.equal(letterEquivalencia("D-"), "Destreza o aprendizaje iniciado");
    assert.equal(letterEquivalencia(null), "");
  });
});

describe("acompañamiento integral", () => {
  it("suma las nueve habilidades", () => {
    assert.equal(acompanamientoTotal(marksAll("S")), 36);
    assert.equal(acompanamientoTotal(marksAll("F")), 27);
    assert.equal(acompanamientoTotal({}), null);
  });

  it("asigna la letra según el total y las marcas bajas", () => {
    assert.equal(acompanamientoLetter(marksAll("S")), "A+");
    assert.equal(acompanamientoLetter(marksAll("F")), "B-");
    assert.equal(
      acompanamientoLetter(withMarks("S", { empatia: "O" })),
      "C+",
    );
    assert.equal(
      acompanamientoLetter(withMarks("S", { empatia: "N" })),
      "C-",
    );
    assert.equal(acompanamientoLetter({}), null);
  });

  it("redacta el comportamiento descriptivo con las habilidades sociales", () => {
    assert.equal(
      comportamientoDescriptivo(marksAll("S")),
      "Transforma los desacuerdos en oportunidades de crecimiento y cooperación",
    );
    assert.equal(
      comportamientoDescriptivo(withMarks("S", { empatia: "N" })),
      "Muestra limitaciones para llegar a acuerdos y asumir compromisos",
    );
    assert.equal(
      comportamientoDescriptivo(
        withMarks("S", { empatia: "N", manejoConflictos: "N" }),
      ),
      "Requiere acompañamiento comportamental",
    );
    assert.equal(
      comportamientoDescriptivo(withMarks("S", { empatia: "O" })),
      "Demuestra habilidades para llegar a acuerdos y asumir compromisos",
    );
    assert.equal(
      comportamientoDescriptivo(marksAll("F")),
      "Se involucra y participa en iniciativas que favorecen la convivencia pacífica",
    );
    assert.equal(comportamientoDescriptivo({}), "");
  });

  it("solo mira las cuatro habilidades sociales", () => {
    assert.equal(SOCIAL_SKILL_FIELDS.length, 4);
    assert.equal(
      comportamientoDescriptivo(withMarks("S", { autoconocimiento: "N" })),
      "Transforma los desacuerdos en oportunidades de crecimiento y cooperación",
    );
  });
});

describe("asistencia y mínimos por materia", () => {
  it("resta las faltas a los días laborables", () => {
    assert.equal(diasAsistidos(69, 2, 3), 64);
    assert.equal(diasAsistidos(null, 1, 1), null);
    assert.equal(diasAsistidos(2, 5, 5), 0);
  });

  it("exige más aportes en lengua que en inglés", () => {
    const aportes = [
      { type: "INDIVIDUAL" },
      { type: "GRUPAL" },
      { type: "SUMATIVA" },
    ];
    assert.equal(missingAportes(aportes, "LENGUA"), 7);
    assert.equal(missingAportes(aportes, "CIENCIAS"), 3);
    assert.equal(missingAportes(aportes, "INGLES"), 1);
  });
});

describe("escritura de notas", () => {
  it("muestra las notas con coma", () => {
    assert.equal(formatGrade(8.5), "8,50");
    assert.equal(formatGrade(null), "—");
    assert.equal(gradeToRaw(8.5), "8,5");
    assert.equal(gradeToRaw(undefined), "");
  });

  it("limpia lo que se escribe", () => {
    assert.equal(cleanGradeInput("8.567"), "8,56");
    assert.equal(cleanGradeInput(","), "0,");
    assert.equal(cleanGradeInput("8a,5"), "8,5");
    assert.equal(cleanGradeInput(""), "");
  });

  it("sugiere la coma olvidada y nunca una nota fuera de rango", () => {
    assert.equal(suggestGrade("85"), "8,5");
    assert.equal(suggestGrade("857"), "8,57");
    assert.equal(suggestGrade("100"), "10");
    assert.equal(suggestGrade("10"), null);
    assert.equal(suggestGrade("10,5"), null);
    assert.equal(suggestGrade("05"), null);
  });

  it("separa las celdas copiadas de Excel", () => {
    assert.deepEqual(parsePastedCells("8,5\t9\r\n\t7.25\r\n"), [
      ["8,5", "9"],
      ["", "7.25"],
    ]);
    assert.deepEqual(parsePastedCells("10"), [["10"]]);
  });
});
