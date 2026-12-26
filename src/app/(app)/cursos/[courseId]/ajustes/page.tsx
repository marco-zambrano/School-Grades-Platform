import { connection } from "next/server";
import { CourseSettingsForm, SchoolYearSettingsForm } from "@/components/course-forms";
import { Page, PageHeader, SectionHeading } from "@/components/ui";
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
  const { schoolYear } = course;

  return (
    <Page>
      <PageHeader
        title="Ajustes del curso"
        subtitle={courseTitle(course.gradeLabel, course.parallel, schoolYear.label)}
      />
      <div className="grid max-w-6xl gap-12 xl:grid-cols-2 xl:gap-16">
        <section>
          <SectionHeading
            title="Grado y paralelo"
            description="El grado decide cómo se calcula el promedio."
          />
          <CourseSettingsForm
            course={{
              id: course.id,
              gradeLabel: course.gradeLabel,
              parallel: course.parallel,
            }}
          />
        </section>
        <section>
          <SectionHeading
            title="Año lectivo y escuela"
            description="Estos datos encabezan y firman las libretas de todos los cursos del año."
          />
          <SchoolYearSettingsForm
            year={{
              id: schoolYear.id,
              label: schoolYear.label,
              institutionName: schoolYear.institutionName,
              amieCode: schoolYear.amieCode,
              district: schoolYear.district,
              principalName: schoolYear.principalName,
              jornada: schoolYear.jornada,
            }}
          />
        </section>
      </div>
    </Page>
  );
}
