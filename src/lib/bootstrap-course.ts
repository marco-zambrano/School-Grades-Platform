import { prisma } from "./prisma";
import {
  DEFAULT_APORTE_ACTIVITIES,
  FIXED_ACTIVITIES,
  SUBJECTS,
  TRIMESTERS,
} from "./subjects";

/**
 * Crea los tres trimestres de un curso con una plantilla por asignatura:
 * aportes editables más las columnas fijas de proyecto, sumativa y refuerzo.
 */
export async function seedCourseGradebooks(courseId: string) {
  for (const number of TRIMESTERS) {
    const trimester = await prisma.trimesterGradebook.create({
      data: { courseId, number },
    });
    for (const subject of SUBJECTS) {
      const subjectBook = await prisma.subjectGradebook.create({
        data: { trimesterId: trimester.id, subjectCode: subject.code },
      });
      await prisma.activity.createMany({
        data: [
          ...DEFAULT_APORTE_ACTIVITIES.map((activity, index) => ({
            subjectGradebookId: subjectBook.id,
            name: activity.name,
            type: activity.type,
            sortOrder: index,
            locked: false,
          })),
          ...FIXED_ACTIVITIES.map((activity) => ({
            subjectGradebookId: subjectBook.id,
            name: activity.name,
            type: activity.type,
            sortOrder: activity.sortOrder,
            locked: true,
          })),
        ],
      });
    }
  }
}
