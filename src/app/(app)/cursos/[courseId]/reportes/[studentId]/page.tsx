import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PrintButton } from "@/components/print-button";
import { ReportSheet } from "@/components/report-sheet";
import { StudentPicker } from "@/components/student-picker";
import { ButtonLink, Page, PageHeader, SegLinks } from "@/components/ui";
import { formatGrade, isInDifficulty } from "@/lib/grades";
import { listCourses } from "@/lib/queries";
import { buildStudentReport, loadCourse } from "@/lib/reports";
import { requireTeacher } from "@/lib/session";
import { SHEETS, parseSheet } from "@/lib/sheets";
import { courseTitle } from "@/lib/subjects";

export const dynamic = "force-dynamic";

export default async function StudentReportPage({
  params,
  searchParams,
}: PageProps<"/cursos/[courseId]/reportes/[studentId]">) {
  const { courseId, studentId } = await params;
  const { hoja } = await searchParams;
  await connection();
  const user = await requireTeacher();
  const course = await loadCourse(user.id, courseId);
  const reports = course.students.map((student) => buildStudentReport(course, student));
  const report = reports.find((item) => item.student.id === studentId);
  if (!report) notFound();

  const links = await listCourses(user.id);
  const current = links.find((link) => link.id === course.id)?.trimester ?? 1;
  const sheet = parseSheet(hoja, current);
  const base = `/cursos/${course.id}/reportes`;
  const people = reports.map((item) => {
    const { average, averageLetter } =
      item.trimesters.find((trimester) => String(trimester.number) === sheet) ?? item.annual;
    return { ...item.student, average, averageLetter };
  });

  return (
    <Page>
      <PageHeader
        title="Libretas para imprimir"
        subtitle={courseTitle(course.gradeLabel, course.parallel, course.schoolYear.label)}
        actions={
          <>
            <ButtonLink href={`${base}/consolidado`}>Cuadro de todo el curso</ButtonLink>
            <ButtonLink href={`${base}/todas?hoja=${sheet}`}>
              Imprimir las {reports.length}
            </ButtonLink>
            <PrintButton>Imprimir esta</PrintButton>
          </>
        }
      />
      <div className="flex flex-col gap-8 xl:flex-row xl:items-start xl:gap-9 print:block">
        <div className="no-print max-w-md xl:hidden">
          <StudentPicker
            basePath={base}
            students={people.map(({ id, fullName }) => ({ id, fullName }))}
            selectedId={studentId}
            sheet={sheet}
          />
        </div>
        <nav aria-label="Estudiantes" className="no-print hidden w-60 flex-none xl:block">
          <p className="flex justify-between px-3.5 pb-1.5 text-sm text-soft">
            <span>Estudiante</span>
            <span>Promedio</span>
          </p>
          {people.map((person) => {
            const active = person.id === studentId;
            return (
              <Link
                key={person.id}
                href={`${base}/${person.id}?hoja=${sheet}`}
                scroll={false}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`row-link flex min-h-[2.67rem] items-center justify-between gap-3 px-3.5 py-1.5 leading-tight ${active ? "bg-fill-strong font-semibold" : ""}`}
              >
                <span className="min-w-0">{person.fullName}</span>
                <span
                  className={`flex-none tabular-nums ${isInDifficulty(person.average) ? "text-low" : "text-soft"}`}
                >
                  {person.averageLetter ?? formatGrade(person.average)}
                </span>
              </Link>
            );
          })}
        </nav>
        <section
          aria-label="Libreta"
          className="flex min-w-0 flex-1 flex-col gap-5 rounded-xl sm:bg-fill sm:p-6 print:block print:p-0"
        >
          <div className="no-print">
            <SegLinks
              label="Período"
              items={SHEETS.map((item) => ({
                href: `${base}/${studentId}?hoja=${item.key}`,
                label: item.label,
                active: item.key === sheet,
              }))}
            />
          </div>
          <ReportSheet report={report} sheet={sheet} />
        </section>
      </div>
    </Page>
  );
}
