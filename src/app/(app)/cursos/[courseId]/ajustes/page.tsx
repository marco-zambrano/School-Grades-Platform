import { connection } from "next/server";
import {
  CourseSettingsForm,
  SchoolYearSettingsForm,
} from "@/components/course-forms";
import { Card, Page, PageHeader, SectionHeading } from "@/components/ui";
import { getOwnedCourse } from "@/lib/queries";
import { requireTeacher } from "@/lib/session";
import { courseTitle } from "@/lib/subjects";

export const dynamic = "force-dynamic";

export default async function CourseSettingsPage({
  params,
}: PageProps<"/cursos/[courseId]/ajustes">) {
  const { courseId } = await params;
  await connection();
  const user = await requireTeacher();
  const course = await getOwnedCourse(user.id, courseId);

  return (
    <Page>
      <PageHeader
        title="Ajustes del curso"
        subtitle={courseTitle(
          course.gradeLabel,
          course.parallel,
          course.schoolYear.label,
        )}
        backHref={`/cursos/${courseId}`}
        backLabel="Volver al curso"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <SectionHeading
            title="Curso"
            description="El grado decide el subnivel y, con él, la fórmula del promedio."
          />
          <Card className="p-5 sm:p-6">
            <CourseSettingsForm
              course={{
                id: course.id,
                gradeLabel: course.gradeLabel,
                parallel: course.parallel,
              }}
            />
          </Card>
        </section>

        <section>
          <SectionHeading
            title="Año lectivo"
            description="Estos datos encabezan y firman las libretas de todos los cursos del año."
          />
          <Card className="p-5 sm:p-6">
            <SchoolYearSettingsForm
              year={{
                id: course.schoolYear.id,
                label: course.schoolYear.label,
                institutionName: course.schoolYear.institutionName,
                amieCode: course.schoolYear.amieCode,
                district: course.schoolYear.district,
                principalName: course.schoolYear.principalName,
                jornada: course.schoolYear.jornada,
              }}
            />
          </Card>
        </section>
      </div>
    </Page>
  );
}
