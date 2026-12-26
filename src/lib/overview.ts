import { isInDifficulty, mean } from "./grades";
import { buildStudentReport, subjectAverageFor, type LoadedCourse } from "./reports";
import { SUBJECTS, trimesterInputs } from "./subjects";

export type NextActivity = { id: string; name: string; missing: number };

export type SubjectOverview = {
  code: string;
  name: string;
  /** Notas que se esperan, sin contar el refuerzo. */
  expected: number;
  missing: number;
  /** Primera actividad por completar, empezando por las que están a medias. */
  next: NextActivity | null;
  /** Actividades con al menos una nota pendiente. */
  openActivities: number;
  averages: number[];
  average: number | null;
  lowCount: number;
};

/** Estado de las siete materias de un curso en un trimestre. */
export function subjectsOverview(
  course: LoadedCourse,
  trimesterNumber: number,
): SubjectOverview[] {
  const trimester = course.trimesters.find((t) => t.number === trimesterNumber);
  const studentCount = course.students.length;

  return SUBJECTS.map((subject) => {
    const book = trimester?.subjects.find((s) => s.subjectCode === subject.code);
    const pending = trimesterInputs(book?.activities ?? []).map((activity) => ({
      id: activity.id,
      name: activity.name,
      missing: studentCount - activity.grades.length,
    }));
    const open = pending.filter((activity) => activity.missing > 0);
    const averages = course.students
      .map((student) =>
        subjectAverageFor(course, trimesterNumber, subject.code, student.id),
      )
      .filter((average): average is number => average !== null);
    return {
      code: subject.code,
      name: subject.name,
      expected: pending.length * studentCount,
      missing: open.reduce((sum, activity) => sum + activity.missing, 0),
      next: open.find((a) => a.missing < studentCount) ?? open[0] ?? null,
      openActivities: open.length,
      averages,
      average: mean(averages),
      lowCount: averages.filter(isInDifficulty).length,
    };
  });
}

export type StudentOverview = {
  id: string;
  fullName: string;
  average: number | null;
  averageLetter: string | null;
  /** Materias con promedio menor a 7. */
  low: string[];
};

export function studentsOverview(
  course: LoadedCourse,
  trimesterNumber: number,
): StudentOverview[] {
  return course.students.map((student) => {
    const trimester = buildStudentReport(course, student).trimesters[trimesterNumber - 1];
    return {
      id: student.id,
      fullName: student.fullName,
      average: trimester.average,
      averageLetter: trimester.averageLetter,
      low: trimester.subjects
        .filter((subject) => isInDifficulty(subject.average))
        .map((subject) => subject.name),
    };
  });
}

export function lowText(low: string[]): string {
  return low.length === 1 ? `Menor a 7 en ${low[0]}` : `Menor a 7 en ${low.length} materias`;
}
