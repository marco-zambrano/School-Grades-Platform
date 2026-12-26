import { cache } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { gradeToRaw } from "@/lib/grades";
import { courseSubnivel } from "@/lib/reports";
import { requireTeacher } from "@/lib/session";
import {
  ACTIVITY_TYPES,
  courseShortTitle,
  isSubjectCode,
  subjectName,
  trimesterInputs,
  trimesterLabel,
} from "@/lib/subjects";

export type CourseLink = {
  id: string;
  title: string;
  yearLabel: string;
  studentCount: number;
  /** Último trimestre con notas; 1 si todavía no hay ninguna. */
  trimester: number;
};

/**
 * Cursos del docente para el menú y el inicio. El primero es el principal:
 * el del año más reciente que ya tiene notas.
 */
export const listCourses = cache(async (teacherId: string): Promise<CourseLink[]> => {
  const [courses, graded] = await Promise.all([
    prisma.course.findMany({
      where: { schoolYear: { teacherId } },
      orderBy: [
        { schoolYear: { label: "desc" } },
        { gradeLabel: "asc" },
        { parallel: "asc" },
      ],
      include: { schoolYear: true, _count: { select: { students: true } } },
    }),
    prisma.trimesterGradebook.findMany({
      where: {
        course: { schoolYear: { teacherId } },
        subjects: { some: { activities: { some: { grades: { some: {} } } } } },
      },
      orderBy: { number: "asc" },
      select: { courseId: true, number: true },
    }),
  ]);
  const lastGraded = new Map(graded.map((t) => [t.courseId, t.number]));
  const latestYear = courses[0]?.schoolYear.label;
  const rank = (course: (typeof courses)[number]) =>
    course.schoolYear.label === latestYear && lastGraded.has(course.id) ? 0 : 1;
  return courses
    .toSorted((a, b) => rank(a) - rank(b))
    .map((course) => ({
      id: course.id,
      title: courseShortTitle(course.gradeLabel, course.parallel),
      yearLabel: course.schoolYear.label,
      studentCount: course._count.students,
      trimester: lastGraded.get(course.id) ?? 1,
    }));
});

export async function getOwnedCourse(teacherId: string, courseId: string) {
  const course = await prisma.course.findFirst({
    where: { id: courseId, schoolYear: { teacherId } },
    include: {
      schoolYear: true,
      students: { orderBy: { sortOrder: "asc" } },
      trimesters: { orderBy: { number: "asc" } },
    },
  });
  if (!course) notFound();
  return course;
}

export async function getOwnedSubject(
  teacherId: string,
  courseId: string,
  trimesterNumber: number,
  subjectCode: string,
) {
  const subject = await prisma.subjectGradebook.findFirst({
    where: {
      subjectCode,
      trimester: {
        number: trimesterNumber,
        courseId,
        course: { schoolYear: { teacherId } },
      },
    },
    include: {
      activities: {
        orderBy: { sortOrder: "asc" },
        include: { grades: true },
      },
      trimester: {
        include: {
          course: {
            include: {
              schoolYear: true,
              students: { orderBy: { sortOrder: "asc" } },
            },
          },
        },
      },
    },
  });
  if (!subject) notFound();
  return subject;
}

/** "2" → 2; cualquier otra cosa que no sea un trimestre → null. */
export function parseTrimester(value: unknown): number | null {
  return value === "1" || value === "2" || value === "3" ? Number(value) : null;
}

const TYPE_ORDER: string[] = Object.values(ACTIVITY_TYPES);

/** La materia de un curso propio con todas sus notas. */
export async function getSubjectPage(params: {
  courseId: string;
  trimester: string;
  subjectCode: string;
}) {
  const trimester = parseTrimester(params.trimester);
  if (trimester === null || !isSubjectCode(params.subjectCode)) notFound();
  const user = await requireTeacher();
  const subject = await getOwnedSubject(
    user.id,
    params.courseId,
    trimester,
    params.subjectCode,
  );
  const { course } = subject.trimester;
  const subnivel = courseSubnivel(course.subnivel);
  // Individuales, grupales, proyecto, sumativa y refuerzo, en ese orden.
  const activities = subject.activities.toSorted(
    (a, b) =>
      TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || a.sortOrder - b.sortOrder,
  );
  return {
    user,
    subject,
    course,
    courseName: courseShortTitle(course.gradeLabel, course.parallel),
    trimester,
    subnivel,
    // Básica elemental no tiene refuerzo.
    activities: subnivel === "BASICA_MEDIA" ? activities : trimesterInputs(activities),
  };
}

/** Lo que necesitan los dos modos de poner notas. */
export async function getGradeEntry(
  params: Parameters<typeof getSubjectPage>[0],
  search: Record<string, string | string[] | undefined>,
) {
  const { user, subject, course, courseName, trimester, subnivel, activities } =
    await getSubjectPage(params);
  return {
    courseId: course.id,
    courseName,
    props: {
      courseHref: `/cursos/${course.id}?trimestre=${trimester}`,
      gradesHref: `/cursos/${course.id}/trimestres/${trimester}/${subject.subjectCode}`,
      gradebookId: subject.id,
      subjectCode: subject.subjectCode,
      subjectTitle: subjectName(subject.subjectCode),
      place: `${courseName}, ${trimesterLabel(trimester)}`,
      subnivel,
      teacherName: user.name ?? "",
      students: course.students.map(({ id, fullName }) => ({ id, fullName })),
      activities: activities.map((activity) => ({
        id: activity.id,
        name: activity.name,
        type: activity.type,
        locked: activity.locked,
        grades: Object.fromEntries(
          activity.grades.map((grade) => [grade.studentId, gradeToRaw(grade.value)]),
        ),
      })),
      startActivityId: activities.find((activity) => activity.id === search.actividad)?.id,
    },
  };
}

export async function getOwnedTrimester(
  teacherId: string,
  courseId: string,
  trimesterNumber: number,
) {
  const trimester = await prisma.trimesterGradebook.findFirst({
    where: {
      courseId,
      number: trimesterNumber,
      course: { schoolYear: { teacherId } },
    },
    include: {
      records: true,
      course: {
        include: {
          schoolYear: true,
          students: { orderBy: { sortOrder: "asc" } },
        },
      },
    },
  });
  if (!trimester) notFound();
  return trimester;
}
