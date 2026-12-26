import { GradeSheet } from "@/components/grade-sheet";
import { NoStudents } from "@/components/no-students";
import { getGradeEntry } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SubjectSheetPage({
  params,
  searchParams,
}: PageProps<"/cursos/[courseId]/trimestres/[trimester]/[subjectCode]/cuadro">) {
  const { courseId, courseName, props } = await getGradeEntry(
    await params,
    await searchParams,
  );
  if (props.students.length === 0) {
    return (
      <NoStudents courseId={courseId} courseName={courseName} backHref={props.courseHref} />
    );
  }
  return <GradeSheet {...props} />;
}
