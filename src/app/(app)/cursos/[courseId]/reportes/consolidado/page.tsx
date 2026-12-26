import { connection } from "next/server";
import { BackLink, Low, Page, PageHeader, SegLinks, buttonClass } from "@/components/ui";
import { formatGrade, isInDifficulty } from "@/lib/grades";
import { getCourseConsolidated } from "@/lib/reports";
import { requireTeacher } from "@/lib/session";
import { SHEETS, parseSheet } from "@/lib/sheets";
import { SUBJECTS, courseTitle, trimesterLabel } from "@/lib/subjects";

export const dynamic = "force-dynamic";

function Grade({ value }: { value: number | null }) {
  return isInDifficulty(value) ? <Low>{formatGrade(value)}</Low> : formatGrade(value);
}

/** La sábana del Excel, un trimestre a la vez para que se pueda leer. */
export default async function ConsolidatedPage({
  params,
  searchParams,
}: PageProps<"/cursos/[courseId]/reportes/consolidado">) {
  const { courseId } = await params;
  const { hoja } = await searchParams;
  await connection();
  const user = await requireTeacher();
  const { course, rows } = await getCourseConsolidated(user.id, courseId);
  const sheet = parseSheet(hoja, 1);
  const isAnnual = sheet === "anual";
  const trimester = Number(sheet) - 1;
  const base = `/cursos/${course.id}/reportes`;
  const columns = isAnnual
    ? [1, 2, 3].map(trimesterLabel)
    : SUBJECTS.map((subject) => subject.name);

  return (
    <Page>
      <div className="-mb-4 -ml-2">
        <BackLink href={base}>Volver a las libretas</BackLink>
      </div>
      <PageHeader
        title="Cuadro de todo el curso"
        subtitle={courseTitle(course.gradeLabel, course.parallel, course.yearLabel)}
        actions={
          <a href={`/api/cursos/${course.id}/exportar`} className={buttonClass("secondary")}>
            Guardar en Excel
          </a>
        }
      />
      <div>
        <SegLinks
          label="Período"
          items={SHEETS.map((item) => ({
            href: `${base}/consolidado?hoja=${item.key}`,
            label: item.label,
            active: item.key === sheet,
          }))}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th scope="col" className="name">
                Estudiante
              </th>
              {columns.map((column) => (
                <th key={column} scope="col" className="min-w-24">
                  {column}
                </th>
              ))}
              <th scope="col" className="group-start min-w-24 !text-ink">
                {isAnnual ? "Promedio anual" : "Promedio"}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const values = isAnnual ? row.trimesterAverages : row.byTrimester[trimester];
              return (
                <tr key={row.studentId}>
                  <th scope="row" className="name">
                    {row.fullName}
                  </th>
                  {values.map((value, index) => (
                    <td key={index}>
                      <Grade value={value} />
                    </td>
                  ))}
                  <td className="group-start text-lg font-semibold">
                    <Grade
                      value={isAnnual ? row.annualAverage : row.trimesterAverages[trimester]}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
