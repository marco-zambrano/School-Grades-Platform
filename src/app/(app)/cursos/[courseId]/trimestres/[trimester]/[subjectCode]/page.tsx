import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { GradeBook } from "@/components/grade-book";
import { NoStudents } from "@/components/no-students";
import { GRADE_MODE_COOKIE } from "@/lib/grade-mode";
import { getGradeEntry } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SubjectPage({
  params,
  searchParams,
}: PageProps<"/cursos/[courseId]/trimestres/[trimester]/[subjectCode]">) {
  const search = await searchParams;
  const { courseId, courseName, props } = await getGradeEntry(await params, search);

  // Quien prefiere la lista llega directo a ella. Al guardar una nota no se
  // redirige: otra pestaña pudo cambiar de modo mientras aquí se escribía.
  const isSaving = (await headers()).has("next-action");
  if (!isSaving && (await cookies()).get(GRADE_MODE_COOKIE)?.value === "lista") {
    const { actividad } = search;
    redirect(
      `${props.gradesHref}/cuadro${typeof actividad === "string" ? `?actividad=${encodeURIComponent(actividad)}` : ""}`,
    );
  }

  if (props.students.length === 0) {
    return (
      <NoStudents courseId={courseId} courseName={courseName} backHref={props.courseHref} />
    );
  }
  return <GradeBook {...props} />;
}
