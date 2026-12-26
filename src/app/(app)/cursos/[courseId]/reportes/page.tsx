import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ButtonLink, EmptyState, Page, PageHeader } from "@/components/ui";
import { getOwnedCourse } from "@/lib/queries";
import { requireTeacher } from "@/lib/session";
import { courseTitle } from "@/lib/subjects";

export const dynamic = "force-dynamic";

export default async function ReportesPage({
  params,
}: PageProps<"/cursos/[courseId]/reportes">) {
  const { courseId } = await params;
  await connection();
  const user = await requireTeacher();
  const course = await getOwnedCourse(user.id, courseId);
  const [first] = course.students;
  if (first) redirect(`/cursos/${course.id}/reportes/${first.id}`);

  return (
    <Page>
      <PageHeader
        title="Libretas para imprimir"
        subtitle={courseTitle(course.gradeLabel, course.parallel, course.schoolYear.label)}
      />
      <EmptyState
        title="Primero escriba la lista de estudiantes"
        description="Cada estudiante tendrá su libreta por trimestre y su informe anual."
      >
        <ButtonLink href={`/cursos/${course.id}/estudiantes`} variant="primary">
          Añadir estudiantes
        </ButtonLink>
      </EmptyState>
    </Page>
  );
}
