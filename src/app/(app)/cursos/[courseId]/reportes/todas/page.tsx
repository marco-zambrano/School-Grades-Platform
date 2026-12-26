import { connection } from "next/server";
import { PrintButton } from "@/components/print-button";
import { ReportSheet } from "@/components/report-sheet";
import { BackLink, Page, PageHeader, SegLinks } from "@/components/ui";
import { buildStudentReport, loadCourse } from "@/lib/reports";
import { requireTeacher } from "@/lib/session";
import { SHEETS, parseSheet } from "@/lib/sheets";
import { courseTitle } from "@/lib/subjects";

export const dynamic = "force-dynamic";

/** Todas las libretas del curso, una por hoja. */
export default async function AllReportsPage({
  params,
  searchParams,
}: PageProps<"/cursos/[courseId]/reportes/todas">) {
  const { courseId } = await params;
  const { hoja } = await searchParams;
  await connection();
  const user = await requireTeacher();
  const course = await loadCourse(user.id, courseId);
  const sheet = parseSheet(hoja, 1);
  const base = `/cursos/${course.id}/reportes`;

  return (
    <Page>
      <div className="no-print -mb-4 -ml-2">
        <BackLink href={base}>Volver a las libretas</BackLink>
      </div>
      <PageHeader
        title={`Imprimir ${course.students.length} libretas`}
        subtitle={courseTitle(course.gradeLabel, course.parallel, course.schoolYear.label)}
        actions={<PrintButton>Imprimir todas</PrintButton>}
      />
      <div className="no-print">
        <SegLinks
          label="Período"
          items={SHEETS.map((item) => ({
            href: `${base}/todas?hoja=${item.key}`,
            label: item.label,
            active: item.key === sheet,
          }))}
        />
      </div>
      <div className="flex flex-col gap-6 rounded-xl sm:bg-fill sm:p-6 print:block print:p-0">
        {course.students.map((student) => (
          <ReportSheet
            key={student.id}
            report={buildStudentReport(course, student)}
            sheet={sheet}
          />
        ))}
      </div>
    </Page>
  );
}
