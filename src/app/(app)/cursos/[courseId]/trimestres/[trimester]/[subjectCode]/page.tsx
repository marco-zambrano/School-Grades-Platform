import { GradeBook } from "@/components/grade-book";
import { BackLink, ButtonLink, EmptyState, Page } from "@/components/ui";
import { gradeToRaw } from "@/lib/grades";
import { getSubjectPage } from "@/lib/queries";
import { subjectName, trimesterLabel } from "@/lib/subjects";

export const dynamic = "force-dynamic";

export default async function SubjectPage({
  params,
  searchParams,
}: PageProps<"/cursos/[courseId]/trimestres/[trimester]/[subjectCode]">) {
  const { user, subject, course, courseName, trimester, subnivel, activities } =
    await getSubjectPage(await params);
  const { actividad, estudiante } = await searchParams;
  const courseHref = `/cursos/${course.id}?trimestre=${trimester}`;

  if (course.students.length === 0) {
    return (
      <Page>
        <BackLink href={courseHref}>Todas las materias</BackLink>
        <EmptyState
          title="Primero escriba la lista de estudiantes"
          description={`${courseName} todavía no tiene estudiantes a quienes poner notas.`}
        >
          <ButtonLink href={`/cursos/${course.id}/estudiantes`} variant="primary">
            Añadir estudiantes
          </ButtonLink>
        </EmptyState>
      </Page>
    );
  }

  return (
    <GradeBook
      courseHref={courseHref}
      sheetHref={`/cursos/${course.id}/trimestres/${trimester}/${subject.subjectCode}/cuadro`}
      gradebookId={subject.id}
      subjectCode={subject.subjectCode}
      subjectTitle={subjectName(subject.subjectCode)}
      place={`${courseName}, ${trimesterLabel(trimester)}`}
      subnivel={subnivel}
      teacherName={user.name ?? ""}
      students={course.students.map(({ id, fullName }) => ({ id, fullName }))}
      activities={activities.map((activity) => ({
        id: activity.id,
        name: activity.name,
        type: activity.type,
        locked: activity.locked,
        grades: Object.fromEntries(
          activity.grades.map((grade) => [grade.studentId, gradeToRaw(grade.value)]),
        ),
      }))}
      startActivityId={activities.find((activity) => activity.id === actividad)?.id}
      startStudentId={course.students.find((student) => student.id === estudiante)?.id}
    />
  );
}
