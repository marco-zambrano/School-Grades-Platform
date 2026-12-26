import Link from "next/link";
import { LetterToggle } from "@/components/preferences";
import { BackLink, ButtonLink, Low, Page, PageHeader, buttonClass } from "@/components/ui";
import {
  formatGrade,
  isInDifficulty,
  letterFromScore,
  mean,
  summarizeStudent,
} from "@/lib/grades";
import { getSubjectPage } from "@/lib/queries";
import {
  ACTIVITY_TYPES,
  subjectName,
  trimesterInputs,
  trimesterLabel,
} from "@/lib/subjects";

export const dynamic = "force-dynamic";

const average = (values: (number | null)[]) =>
  mean(values.filter((value): value is number => value !== null));

export default async function SubjectSheetPage({
  params,
}: PageProps<"/cursos/[courseId]/trimestres/[trimester]/[subjectCode]/cuadro">) {
  const { subject, course, courseName, trimester, subnivel, activities } =
    await getSubjectPage(await params);
  const isMedia = subnivel === "BASICA_MEDIA";
  const gradesHref = `/cursos/${course.id}/trimestres/${trimester}/${subject.subjectCode}`;

  const required = trimesterInputs(activities);
  // El refuerzo solo ocupa columnas cuando alguien lo tiene.
  const columns = activities.filter(
    (activity) => required.includes(activity) || activity.grades.length > 0,
  );
  const startsGroup = (index: number) =>
    index > 0 &&
    columns[index].type !== columns[index - 1].type &&
    columns[index].type !== ACTIVITY_TYPES.SUMATIVA;

  const rows = course.students.map((student) => {
    const values = columns.map(
      (activity) =>
        activity.grades.find((grade) => grade.studentId === student.id)?.value ?? null,
    );
    const summary = summarizeStudent(
      columns.map((activity, index) => ({ type: activity.type, value: values[index] })),
      subnivel,
    );
    return { student, values, summary };
  });

  const open = required
    .map((activity) => ({
      name: activity.name,
      missing: course.students.length - activity.grades.length,
    }))
    .filter((activity) => activity.missing > 0);
  const missing = open.reduce((sum, activity) => sum + activity.missing, 0);
  const missingText =
    missing === 0
      ? "Están todas las notas."
      : `${missing === 1 ? "Falta 1 nota" : `Faltan ${missing} notas`}${
          open.length === 1 ? ` de ${open[0].name}` : ` en ${open.length} actividades`
        }.`;

  return (
    <Page className="mx-auto w-full max-w-[90rem]">
      <div className="-mb-4 -ml-2">
        <BackLink href={gradesHref}>Volver a poner notas</BackLink>
      </div>
      <PageHeader
        title={subjectName(subject.subjectCode)}
        subtitle={`${courseName}, ${trimesterLabel(trimester)}. ${missingText}`}
        actions={
          <>
            <LetterToggle className={buttonClass("secondary")} />
            {missing > 0 ? (
              <ButtonLink href={gradesHref} variant="primary">
                Poner las que faltan
              </ButtonLink>
            ) : null}
          </>
        }
      />

      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th scope="col" className="name">
                Estudiante
              </th>
              {columns.map((activity, index) => (
                <th
                  key={activity.id}
                  scope="col"
                  className={`min-w-20 ${startsGroup(index) ? "group-start" : ""}`}
                >
                  {activity.name}
                </th>
              ))}
              {isMedia ? (
                <>
                  <th scope="col" className="group-start min-w-20">
                    Aportes 70&nbsp;%
                  </th>
                  <th scope="col" className="min-w-20">
                    Evaluación 30&nbsp;%
                  </th>
                </>
              ) : null}
              <th scope="col" className={`min-w-24 !text-ink ${isMedia ? "" : "group-start"}`}>
                Promedio
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ student, values, summary }) => (
              <tr key={student.id}>
                <th scope="row" className="name">
                  {student.fullName}
                </th>
                {values.map((value, index) => {
                  const activity = columns[index];
                  const expected = required.includes(activity);
                  return (
                    <td
                      key={activity.id}
                      className={`!p-1 ${startsGroup(index) ? "group-start" : ""}`}
                    >
                      <Link
                        href={`${gradesHref}?actividad=${activity.id}&estudiante=${student.id}`}
                        prefetch={false}
                        aria-label={`${activity.name} de ${student.fullName}: ${
                          value === null ? "sin nota" : formatGrade(value)
                        }. Cambiar`}
                        className={`row-link flex min-h-[2.67rem] items-center justify-center ${
                          value === null && expected ? "bg-fill text-sm font-semibold" : ""
                        }`}
                      >
                        {value === null ? (expected ? "Falta" : "—") : formatGrade(value)}
                      </Link>
                    </td>
                  );
                })}
                {isMedia ? (
                  <>
                    <td className="group-start text-soft">{formatGrade(summary.aportes70)}</td>
                    <td className="text-soft">{formatGrade(summary.eval30)}</td>
                  </>
                ) : null}
                <td className={`text-lg font-semibold ${isMedia ? "" : "group-start"}`}>
                  {isInDifficulty(summary.subjectAverage) ? (
                    <Low>{formatGrade(summary.subjectAverage)}</Low>
                  ) : (
                    formatGrade(summary.subjectAverage)
                  )}
                  {isMedia || summary.subjectAverage === null ? null : (
                    <span className="ml-2 font-normal text-soft">
                      {letterFromScore(summary.subjectAverage)}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="name">
                Promedio del curso
              </th>
              {columns.map((activity, index) => (
                <td key={activity.id} className={startsGroup(index) ? "group-start" : ""}>
                  {formatGrade(average(rows.map((row) => row.values[index])))}
                </td>
              ))}
              {isMedia ? (
                <>
                  <td className="group-start">
                    {formatGrade(average(rows.map((row) => row.summary.aportes70)))}
                  </td>
                  <td>{formatGrade(average(rows.map((row) => row.summary.eval30)))}</td>
                </>
              ) : null}
              <td className={isMedia ? "" : "group-start"}>
                {formatGrade(average(rows.map((row) => row.summary.subjectAverage)))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex flex-wrap gap-x-10 gap-y-2 text-sm">
        <Low>Promedio menor a 7</Low>
        <span className="text-soft">Toque una nota para cambiarla.</span>
        {isMedia ? (
          <span className="text-soft">El refuerzo solo cuenta cuando sube la nota.</span>
        ) : null}
      </div>
    </Page>
  );
}
