import { notFound } from "next/navigation";
import { prisma } from "./prisma";
import {
  acompanamientoLetter,
  acompanamientoTotal,
  comportamientoDescriptivo,
  computeAnnualAverage,
  computeSubjectAverage,
  computeTrimesterAverage,
  diasAsistidos,
  equivalenciaFromLetter,
  letterEquivalencia,
  letterFromScore,
  reportEquivalencia,
  type ActivityScore,
  type SkillMarks,
} from "./grades";
import {
  SKILLS,
  SUBJECTS,
  TRIMESTERS,
  isSubnivel,
  nextGradeLabel,
  type Subnivel,
} from "./subjects";

export type Asistencia = {
  totalDays: number | null;
  diasAsistidos: number | null;
  faltasJustificadas: number;
  faltasInjustificadas: number;
  atrasos: number;
};

export type Acompanamiento = {
  marks: SkillMarks;
  total: number | null;
  letter: string | null;
  equivalencia: string;
  descriptivo: string;
};

export type SubjectCell = {
  code: string;
  name: string;
  average: number | null;
  letter: string | null;
  equivalencia: string;
};

export type TrimesterReport = {
  number: number;
  average: number | null;
  averageLetter: string | null;
  equivalencia: string;
  subjects: SubjectCell[];
  asistencia: Asistencia;
  acompanamiento: Acompanamiento;
  animacionLectura: string | null;
  computacion: string | null;
  observaciones: string;
};

export type AnnualSubjectRow = {
  code: string;
  name: string;
  byTrimester: (number | null)[];
  average: number | null;
  letter: string | null;
  equivalencia: string;
};

export type StudentReport = {
  student: { id: string; fullName: string };
  course: {
    id: string;
    gradeLabel: string;
    parallel: string;
    subnivel: Subnivel;
  };
  schoolYear: {
    label: string;
    institutionName: string;
    amieCode: string;
    district: string;
    principalName: string;
    jornada: string;
  };
  teacherName: string;
  trimesters: TrimesterReport[];
  annual: {
    subjects: AnnualSubjectRow[];
    average: number | null;
    averageLetter: string | null;
    equivalencia: string;
    promoted: boolean;
    nextGrade: string;
  };
};

function courseSubnivel(value: string): Subnivel {
  return isSubnivel(value) ? value : "BASICA_MEDIA";
}

const courseInclude = {
  schoolYear: { include: { teacher: { select: { name: true } } } },
  students: { orderBy: { sortOrder: "asc" } },
  trimesters: {
    orderBy: { number: "asc" },
    include: {
      records: true,
      subjects: {
        include: {
          activities: {
            orderBy: { sortOrder: "asc" },
            include: { grades: true },
          },
        },
      },
    },
  },
} as const;

type LoadedCourse = Awaited<ReturnType<typeof loadCourse>>;

export async function loadCourse(teacherId: string, courseId: string) {
  const course = await prisma.course.findFirst({
    where: { id: courseId, schoolYear: { teacherId } },
    include: courseInclude,
  });
  if (!course) notFound();
  return course;
}

function scoresFor(
  course: LoadedCourse,
  trimesterNumber: number,
  subjectCode: string,
  studentId: string,
): ActivityScore[] {
  const trimester = course.trimesters.find((t) => t.number === trimesterNumber);
  const subject = trimester?.subjects.find((s) => s.subjectCode === subjectCode);
  if (!subject) return [];
  return subject.activities.map((activity) => ({
    type: activity.type,
    value:
      activity.grades.find((grade) => grade.studentId === studentId)?.value ??
      null,
  }));
}

/** Promedio de asignatura de un estudiante en un trimestre. */
export function subjectAverageFor(
  course: LoadedCourse,
  trimesterNumber: number,
  subjectCode: string,
  studentId: string,
): number | null {
  return computeSubjectAverage(
    scoresFor(course, trimesterNumber, subjectCode, studentId),
    courseSubnivel(course.subnivel),
  );
}

function recordFor(
  course: LoadedCourse,
  trimesterNumber: number,
  studentId: string,
) {
  const trimester = course.trimesters.find((t) => t.number === trimesterNumber);
  return {
    trimester,
    record: trimester?.records.find((r) => r.studentId === studentId) ?? null,
  };
}

function buildAcompanamiento(
  record: { [key: string]: unknown } | null,
): Acompanamiento {
  const marks: SkillMarks = {};
  for (const skill of SKILLS) {
    const value = record?.[skill.field];
    marks[skill.field] = typeof value === "string" ? value : null;
  }
  const letter = acompanamientoLetter(marks);
  return {
    marks,
    total: acompanamientoTotal(marks),
    letter,
    equivalencia: letterEquivalencia(letter),
    descriptivo: comportamientoDescriptivo(marks),
  };
}

function buildTrimester(
  course: LoadedCourse,
  studentId: string,
  trimesterNumber: number,
): TrimesterReport {
  const subnivel = courseSubnivel(course.subnivel);
  const { trimester, record } = recordFor(course, trimesterNumber, studentId);

  const subjects: SubjectCell[] = SUBJECTS.map((subject) => {
    const average = subjectAverageFor(
      course,
      trimesterNumber,
      subject.code,
      studentId,
    );
    return {
      code: subject.code,
      name: subject.name,
      average,
      letter: subnivel === "BASICA_ELEMENTAL" ? letterFromScore(average) : null,
      equivalencia: reportEquivalencia(average, subnivel),
    };
  });

  const average = computeTrimesterAverage(subjects.map((s) => s.average));
  const faltasJustificadas = record?.faltasJustificadas ?? 0;
  const faltasInjustificadas = record?.faltasInjustificadas ?? 0;

  return {
    number: trimesterNumber,
    average,
    averageLetter: subnivel === "BASICA_ELEMENTAL" ? letterFromScore(average) : null,
    equivalencia: reportEquivalencia(average, subnivel),
    subjects,
    asistencia: {
      totalDays: trimester?.totalDays ?? null,
      diasAsistidos: diasAsistidos(
        trimester?.totalDays ?? null,
        faltasJustificadas,
        faltasInjustificadas,
      ),
      faltasJustificadas,
      faltasInjustificadas,
      atrasos: record?.atrasos ?? 0,
    },
    acompanamiento: buildAcompanamiento(record),
    animacionLectura: record?.animacionLectura ?? null,
    computacion: record?.computacion ?? null,
    observaciones: record?.observaciones ?? "",
  };
}

export async function getStudentReport(
  teacherId: string,
  courseId: string,
  studentId: string,
): Promise<StudentReport> {
  const course = await loadCourse(teacherId, courseId);
  const student = course.students.find((s) => s.id === studentId);
  if (!student) notFound();
  const subnivel = courseSubnivel(course.subnivel);

  const trimesters = TRIMESTERS.map((number) =>
    buildTrimester(course, student.id, number),
  );

  const annualSubjects: AnnualSubjectRow[] = SUBJECTS.map((subject) => {
    const byTrimester = trimesters.map(
      (t) => t.subjects.find((s) => s.code === subject.code)?.average ?? null,
    );
    const average = computeAnnualAverage(byTrimester);
    return {
      code: subject.code,
      name: subject.name,
      byTrimester,
      average,
      letter: subnivel === "BASICA_ELEMENTAL" ? letterFromScore(average) : null,
      equivalencia: reportEquivalencia(average, subnivel),
    };
  });

  const annualAverage = computeAnnualAverage(trimesters.map((t) => t.average));

  return {
    student: { id: student.id, fullName: student.fullName },
    course: {
      id: course.id,
      gradeLabel: course.gradeLabel,
      parallel: course.parallel,
      subnivel,
    },
    schoolYear: {
      label: course.schoolYear.label,
      institutionName: course.schoolYear.institutionName,
      amieCode: course.schoolYear.amieCode,
      district: course.schoolYear.district,
      principalName: course.schoolYear.principalName,
      jornada: course.schoolYear.jornada,
    },
    teacherName: course.schoolYear.teacher.name,
    trimesters,
    annual: {
      subjects: annualSubjects,
      average: annualAverage,
      averageLetter:
        subnivel === "BASICA_ELEMENTAL" ? letterFromScore(annualAverage) : null,
      equivalencia: reportEquivalencia(annualAverage, subnivel),
      promoted: annualAverage !== null && annualAverage >= 7,
      nextGrade: nextGradeLabel(course.gradeLabel),
    },
  };
}

export type ConsolidatedRow = {
  studentId: string;
  fullName: string;
  /** [trimestre][asignatura] */
  byTrimester: (number | null)[][];
  trimesterAverages: (number | null)[];
  annualAverage: number | null;
  annualLetter: string | null;
};

/** Equivalente a la hoja SABANA: todas las notas del curso en una tabla. */
export async function getCourseConsolidated(
  teacherId: string,
  courseId: string,
) {
  const course = await loadCourse(teacherId, courseId);
  const subnivel = courseSubnivel(course.subnivel);

  const rows: ConsolidatedRow[] = course.students.map((student) => {
    const byTrimester = TRIMESTERS.map((number) =>
      SUBJECTS.map((subject) =>
        subjectAverageFor(course, number, subject.code, student.id),
      ),
    );
    const trimesterAverages = byTrimester.map((averages) =>
      computeTrimesterAverage(averages),
    );
    const annualAverage = computeAnnualAverage(trimesterAverages);
    return {
      studentId: student.id,
      fullName: student.fullName,
      byTrimester,
      trimesterAverages,
      annualAverage,
      annualLetter:
        subnivel === "BASICA_ELEMENTAL" ? letterFromScore(annualAverage) : null,
    };
  });

  return {
    course: {
      id: course.id,
      gradeLabel: course.gradeLabel,
      parallel: course.parallel,
      subnivel,
      yearLabel: course.schoolYear.label,
    },
    rows,
  };
}

export { equivalenciaFromLetter };
