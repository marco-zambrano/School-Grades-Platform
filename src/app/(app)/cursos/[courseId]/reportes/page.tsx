import { Fragment } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ButtonLink,
  Card,
  Chip,
  EmptyState,
  Page,
  PageHeader,
  SectionHeading,
} from "@/components/ui";
import { getCourseConsolidated } from "@/lib/reports";
import { requireTeacher } from "@/lib/session";
import {
  SUBJECTS,
  SUBNIVEL_LABELS,
  subjectShortName,
  trimesterLabel,
} from "@/lib/subjects";

export const dynamic = "force-dynamic";

function cellText(value: number | null) {
  return value === null ? "—" : value.toFixed(2);
}

export default async function ReportesPage({
  params,
}: PageProps<"/cursos/[courseId]/reportes">) {
  const { courseId } = await params;
  await connection();
  const user = await requireTeacher();
  const { course, rows } = await getCourseConsolidated(user.id, courseId);

  return (
    <Page>
      <PageHeader
        title="Libretas"
        subtitle="Elija un estudiante para ver su informe por trimestre y su informe anual."
        backHref={`/cursos/${courseId}`}
        backLabel="Volver al curso"
        meta={
          <>
            <Chip>
              {course.gradeLabel} {course.parallel}
            </Chip>
            <Chip>{course.yearLabel}</Chip>
            <Chip tone="accent">{SUBNIVEL_LABELS[course.subnivel]}</Chip>
          </>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          title="No hay estudiantes todavía"
          description="Añada la nómina del curso para generar las libretas."
        >
          <ButtonLink href={`/cursos/${courseId}`} direction="back">
            Ir a la nómina
          </ButtonLink>
        </EmptyState>
      ) : (
        <>
          <section className="mb-8">
            <SectionHeading
              title="Estudiantes"
              description="Cada libreta se abre lista para imprimir."
            />
            <div className="stagger grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((row) => (
                <Link
                  key={row.studentId}
                  href={`/cursos/${courseId}/reportes/${row.studentId}`}
                  transitionTypes={["nav-forward"]}
                  className="app-card card-interactive flex items-center justify-between gap-3 rounded-xl p-3.5"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {row.fullName}
                  </span>
                  <span className="text-muted shrink-0 text-sm font-semibold tabular-nums">
                    {row.annualAverage === null
                      ? "—"
                      : course.subnivel === "BASICA_ELEMENTAL"
                        ? row.annualLetter
                        : row.annualAverage.toFixed(2)}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <SectionHeading
              title="Consolidado del curso"
              description="Promedio de cada asignatura por trimestre, como la sábana del Excel."
            />
            <Card className="overflow-x-auto">
              <table className="grade-table text-xs">
                <thead>
                  <tr>
                    <th
                      rowSpan={2}
                      className="sticky-name min-w-52 p-3 text-left align-bottom font-semibold uppercase tracking-wide"
                    >
                      Estudiante
                    </th>
                    {[1, 2, 3].map((number) => (
                      <th
                        key={number}
                        colSpan={SUBJECTS.length + 1}
                        className="p-2 text-center font-semibold uppercase tracking-wide"
                      >
                        {trimesterLabel(number)}
                      </th>
                    ))}
                    <th
                      rowSpan={2}
                      className="min-w-20 p-3 text-center align-bottom font-semibold uppercase tracking-wide"
                    >
                      Anual
                    </th>
                  </tr>
                  <tr>
                    {[0, 1, 2].map((index) => (
                      <Fragment key={index}>
                        {SUBJECTS.map((subject) => (
                          <th
                            key={subject.code}
                            className="min-w-16 p-2 text-center font-medium"
                          >
                            {subjectShortName(subject.code)}
                          </th>
                        ))}
                        <th className="min-w-16 p-2 text-center font-semibold">
                          Prom.
                        </th>
                      </Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.studentId}>
                      <th
                        scope="row"
                        className="sticky-name p-3 text-left font-medium"
                      >
                        {row.fullName}
                      </th>
                      {row.byTrimester.map((averages, trimesterIndex) => (
                        <Fragment key={trimesterIndex}>
                          {averages.map((value, subjectIndex) => (
                            <td
                              key={subjectIndex}
                              className={`p-2 text-center tabular-nums ${
                                value !== null && value < 7 ? "text-danger" : ""
                              }`}
                            >
                              {cellText(value)}
                            </td>
                          ))}
                          <td className="app-card-sunken p-2 text-center font-semibold tabular-nums">
                            {cellText(row.trimesterAverages[trimesterIndex])}
                          </td>
                        </Fragment>
                      ))}
                      <td className="app-card-sunken p-2 text-center font-semibold tabular-nums">
                        {cellText(row.annualAverage)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </section>
        </>
      )}
    </Page>
  );
}
