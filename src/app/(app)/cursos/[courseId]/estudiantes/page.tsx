import { connection } from "next/server";
import { StudentList } from "@/components/student-list";
import { AddStudents } from "@/components/student-forms";
import { ButtonLink, Page, PageHeader } from "@/components/ui";
import { formatGrade } from "@/lib/grades";
import { lowText, studentsOverview } from "@/lib/overview";
import { listCourses } from "@/lib/queries";
import { loadCourse } from "@/lib/reports";
import { requireTeacher } from "@/lib/session";
import { courseTitle, trimesterLabel } from "@/lib/subjects";

export const dynamic = "force-dynamic";

export default async function StudentsPage({
  params,
}: PageProps<"/cursos/[courseId]/estudiantes">) {
  const { courseId } = await params;
  await connection();
  const user = await requireTeacher();
  const course = await loadCourse(user.id, courseId);
  const links = await listCourses(user.id);
  const trimester = links.find((link) => link.id === course.id)?.trimester ?? 1;
  const students = studentsOverview(course, trimester);

  return (
    <Page>
      <PageHeader
        title="Estudiantes"
        subtitle={courseTitle(course.gradeLabel, course.parallel, course.schoolYear.label)}
        actions={
          students.length > 0 ? (
            <ButtonLink href={`/cursos/${course.id}`}>Ir a las materias</ButtonLink>
          ) : null
        }
      />
      <div className="flex flex-col gap-10 xl:flex-row xl:items-start xl:gap-14">
        {students.length === 0 ? (
          <p className="max-w-md flex-1 text-lg text-soft">
            La lista está vacía. Escriba los nombres uno por uno, o pegue la lista completa si ya
            la tiene en Excel o Word.
          </p>
        ) : (
          <StudentList
            averageLabel={`Promedio, ${trimesterLabel(trimester)}`}
            students={students.map((student) => ({
              id: student.id,
              fullName: student.fullName,
              average: student.averageLetter
                ? `${formatGrade(student.average)} (${student.averageLetter})`
                : formatGrade(student.average),
              low: student.low.length > 0 ? lowText(student.low) : "",
            }))}
          />
        )}
        <AddStudents courseId={course.id} startWithList={students.length === 0} />
      </div>
    </Page>
  );
}
