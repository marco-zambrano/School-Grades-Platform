import { ViewTransition } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { PrintButton } from "@/components/print-button";
import { AnnualSheet, TrimesterSheet } from "@/components/report-sheet";
import { Chip, Page, PageHeader } from "@/components/ui";
import { getStudentReport } from "@/lib/reports";
import { requireTeacher } from "@/lib/session";
import { TRIMESTERS, trimesterLabel } from "@/lib/subjects";

export const dynamic = "force-dynamic";

const SHEETS = [
  ...TRIMESTERS.map((number) => ({
    key: String(number),
    label: trimesterLabel(number),
  })),
  { key: "anual", label: "Informe anual" },
];

export default async function StudentReportPage({
  params,
  searchParams,
}: PageProps<"/cursos/[courseId]/reportes/[studentId]">) {
  const { courseId, studentId } = await params;
  const { hoja } = await searchParams;
  await connection();
  const user = await requireTeacher();
  const report = await getStudentReport(user.id, courseId, studentId);

  const requested = typeof hoja === "string" ? hoja : "1";
  const active = SHEETS.some((sheet) => sheet.key === requested)
    ? requested
    : "1";
  const trimester = report.trimesters.find(
    (item) => String(item.number) === active,
  );

  return (
    <Page>
      <PageHeader
        title={report.student.fullName}
        subtitle="Revise la libreta y use Imprimir para guardarla en PDF o enviarla a papel."
        backHref={`/cursos/${courseId}/reportes`}
        backLabel="Volver a las libretas"
        meta={
          <>
            <Chip>
              {report.course.gradeLabel} {report.course.parallel}
            </Chip>
            <Chip>{report.schoolYear.label}</Chip>
            {report.annual.average !== null ? (
              <Chip tone={report.annual.promoted ? "accent" : "warning"}>
                Promedio anual {report.annual.average.toFixed(2)}
              </Chip>
            ) : null}
          </>
        }
        actions={<PrintButton label="Imprimir libreta" />}
      />

      <nav
        aria-label="Hojas del informe"
        className="no-print app-card-muted mb-6 flex flex-wrap gap-1 rounded-xl border p-1"
      >
        {SHEETS.map((sheet) => {
          const isActive = sheet.key === active;
          return (
            <Link
              key={sheet.key}
              href={`/cursos/${courseId}/reportes/${studentId}?hoja=${sheet.key}`}
              scroll={false}
              replace
              aria-current={isActive ? "page" : undefined}
              className={`btn min-h-9 flex-1 rounded-lg px-3 text-sm ${
                isActive ? "btn-primary" : "btn-ghost"
              }`}
            >
              {sheet.label}
            </Link>
          );
        })}
      </nav>

      <ViewTransition
        key={active}
        name="report-sheet"
        share="cross"
        enter="cross"
        default="none"
      >
        <div>
          {active === "anual" || !trimester ? (
            <AnnualSheet report={report} />
          ) : (
            <TrimesterSheet report={report} trimester={trimester} />
          )}
        </div>
      </ViewTransition>
    </Page>
  );
}
