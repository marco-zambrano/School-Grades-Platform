import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  AddActivityForm,
  DeleteActivityButton,
} from "@/components/add-activity-form";
import { GradeInput } from "@/components/grade-input";
import {
  ButtonLink,
  Card,
  Chip,
  Notice,
  Page,
  PageHeader,
} from "@/components/ui";
import { formatGrade, missingAportes, summarizeStudent } from "@/lib/grades";
import { getOwnedSubject } from "@/lib/queries";
import { requireTeacher } from "@/lib/session";
import {
  ACTIVITY_TYPES,
  SUBNIVEL_LABELS,
  activityTypeLabel,
  isSubjectCode,
  isSubnivel,
  subjectMinAportes,
  subjectName,
  trimesterLabel,
} from "@/lib/subjects";

export const dynamic = "force-dynamic";

export default async function SubjectPage({
  params,
}: PageProps<"/cursos/[courseId]/trimestres/[trimester]/[subjectCode]">) {
  const { courseId, trimester: trimesterParam, subjectCode } = await params;
  const trimester = Number(trimesterParam);
  if (
    !Number.isInteger(trimester) ||
    trimester < 1 ||
    trimester > 3 ||
    !isSubjectCode(subjectCode)
  ) {
    notFound();
  }

  await connection();
  const user = await requireTeacher();
  const subject = await getOwnedSubject(user.id, courseId, trimester, subjectCode);
  const { course } = subject.trimester;
  const subnivel = isSubnivel(course.subnivel) ? course.subnivel : "BASICA_MEDIA";
  const isMedia = subnivel === "BASICA_MEDIA";

  const individuales = subject.activities.filter(
    (a) => a.type === ACTIVITY_TYPES.INDIVIDUAL,
  );
  const grupales = subject.activities.filter(
    (a) => a.type === ACTIVITY_TYPES.GRUPAL,
  );
  const aportes = [...individuales, ...grupales];
  const proyecto = subject.activities.find(
    (a) => a.type === ACTIVITY_TYPES.PROYECTO,
  );
  const sumativa = subject.activities.find(
    (a) => a.type === ACTIVITY_TYPES.SUMATIVA,
  );
  const refuerzos = isMedia
    ? subject.activities.filter((a) => a.type.startsWith("REFUERZO_"))
    : [];

  /** Columnas editables en orden, para moverse con las flechas. */
  const editable = [
    ...aportes,
    ...(proyecto ? [proyecto] : []),
    ...(sumativa ? [sumativa] : []),
    ...refuerzos,
  ];
  const colOf = new Map(editable.map((activity, index) => [activity.id, index]));

  const gradesByActivity = new Map(
    subject.activities.map((activity) => [
      activity.id,
      new Map(activity.grades.map((grade) => [grade.studentId, grade.value])),
    ]),
  );
  const missing = missingAportes(subject.activities, subject.subjectCode);

  function Cell({
    activity,
    studentId,
    studentName,
    row,
  }: {
    activity: { id: string };
    studentId: string;
    studentName: string;
    row: number;
  }) {
    return (
      <td className="p-1.5 text-center">
        <GradeInput
          activityId={activity.id}
          studentId={studentId}
          initial={gradesByActivity.get(activity.id)?.get(studentId) ?? null}
          row={row}
          col={colOf.get(activity.id) ?? 0}
          label={`Nota de ${studentName}`}
        />
      </td>
    );
  }

  const evaluationSpan = isMedia ? 3 : 2;

  return (
    <Page>
      <PageHeader
        title={subjectName(subject.subjectCode)}
        subtitle="Las notas van de 0 a 10. Se guardan solas; use Enter o las flechas para bajar."
        backHref={`/cursos/${courseId}`}
        backLabel="Volver al curso"
        meta={
          <>
            <Chip>
              {course.gradeLabel} {course.parallel}
            </Chip>
            <Chip>{trimesterLabel(trimester)}</Chip>
            <Chip tone="accent">{SUBNIVEL_LABELS[subnivel]}</Chip>
            <Chip>
              {aportes.length} de {subjectMinAportes(subject.subjectCode)} aportes
            </Chip>
          </>
        }
        actions={
          <ButtonLink
            href={`/cursos/${courseId}/trimestres/${trimester}/registro`}
          >
            Registro del trimestre
          </ButtonLink>
        }
      />

      {missing > 0 ? (
        <Notice>
          Faltan {missing} aporte{missing === 1 ? "" : "s"}: esta materia exige al
          menos {subjectMinAportes(subject.subjectCode)} entre individuales y
          grupales.
        </Notice>
      ) : null}

      {course.students.length === 0 ? (
        <Card className="border-dashed p-8 text-center">
          <p className="text-muted text-sm">
            Añada estudiantes a la nómina antes de registrar notas.
          </p>
          <div className="mt-4">
            <ButtonLink href={`/cursos/${courseId}`} direction="back">
              Ir a la nómina
            </ButtonLink>
          </div>
        </Card>
      ) : (
        <div className="app-card overflow-x-auto rounded-2xl">
          <table className="grade-table text-sm">
            <thead>
              <tr>
                <th
                  rowSpan={2}
                  className="sticky-name min-w-56 p-3 text-left align-bottom text-xs font-semibold uppercase tracking-wide"
                >
                  Estudiante
                </th>
                {individuales.length ? (
                  <th
                    colSpan={individuales.length}
                    className="p-2 text-center text-xs font-semibold uppercase tracking-wide"
                  >
                    Actividades individuales
                  </th>
                ) : null}
                {grupales.length ? (
                  <th
                    colSpan={grupales.length}
                    className="p-2 text-center text-xs font-semibold uppercase tracking-wide"
                  >
                    Actividades grupales
                  </th>
                ) : null}
                <th
                  colSpan={evaluationSpan}
                  className="p-2 text-center text-xs font-semibold uppercase tracking-wide"
                >
                  Evaluación
                </th>
                {refuerzos.length ? (
                  <th
                    colSpan={refuerzos.length}
                    className="p-2 text-center text-xs font-semibold uppercase tracking-wide"
                  >
                    Refuerzo académico
                  </th>
                ) : null}
                <th
                  rowSpan={2}
                  className="min-w-24 p-3 text-center align-bottom text-xs font-semibold uppercase tracking-wide"
                >
                  Promedio
                </th>
              </tr>
              <tr>
                {aportes.map((activity) => (
                  <th
                    key={activity.id}
                    className="min-w-20 p-2 text-center align-bottom text-xs font-medium"
                  >
                    {activity.name}
                  </th>
                ))}
                {isMedia ? (
                  <th className="min-w-20 p-2 text-center align-bottom text-xs font-medium">
                    Aportes 70%
                  </th>
                ) : null}
                <th className="min-w-20 p-2 text-center align-bottom text-xs font-medium">
                  Proyecto
                </th>
                <th className="min-w-20 p-2 text-center align-bottom text-xs font-medium">
                  Sumativa
                </th>
                {isMedia ? (
                  <th className="min-w-20 p-2 text-center align-bottom text-xs font-medium">
                    Evaluación 30%
                  </th>
                ) : null}
                {refuerzos.map((activity) => (
                  <th
                    key={activity.id}
                    className="min-w-20 p-2 text-center align-bottom text-xs font-medium"
                  >
                    {activityTypeLabel(activity.type)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {course.students.map((student, row) => {
                const scores = subject.activities.map((activity) => ({
                  type: activity.type,
                  value:
                    gradesByActivity.get(activity.id)?.get(student.id) ?? null,
                }));
                const summary = summarizeStudent(scores, subnivel);
                const low =
                  summary.subjectAverage !== null && summary.subjectAverage < 7;
                return (
                  <tr key={student.id}>
                    <th
                      scope="row"
                      className="sticky-name p-3 text-left text-sm font-medium"
                    >
                      <span className="text-muted mr-2 text-xs tabular-nums">
                        {row + 1}
                      </span>
                      {student.fullName}
                    </th>
                    {aportes.map((activity) => (
                      <Cell
                        key={activity.id}
                        activity={activity}
                        studentId={student.id}
                        studentName={student.fullName}
                        row={row}
                      />
                    ))}
                    {isMedia ? (
                      <td className="app-card-sunken p-2 text-center tabular-nums">
                        {formatGrade(summary.aportes70)}
                      </td>
                    ) : null}
                    {proyecto ? (
                      <Cell
                        activity={proyecto}
                        studentId={student.id}
                        studentName={student.fullName}
                        row={row}
                      />
                    ) : (
                      <td />
                    )}
                    {sumativa ? (
                      <Cell
                        activity={sumativa}
                        studentId={student.id}
                        studentName={student.fullName}
                        row={row}
                      />
                    ) : (
                      <td />
                    )}
                    {isMedia ? (
                      <td className="app-card-sunken p-2 text-center tabular-nums">
                        {formatGrade(summary.eval30)}
                      </td>
                    ) : null}
                    {refuerzos.map((activity) => (
                      <Cell
                        key={activity.id}
                        activity={activity}
                        studentId={student.id}
                        studentName={student.fullName}
                        row={row}
                      />
                    ))}
                    <td
                      className={`app-card-sunken p-2 text-center font-semibold tabular-nums ${
                        low ? "text-danger" : ""
                      }`}
                    >
                      {formatGrade(summary.subjectAverage)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <section className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight">
            Aportes configurados
          </h2>
          <p className="text-muted mt-1 text-sm">
            Las columnas de proyecto, sumativa y refuerzo son fijas.
          </p>
          <ul className="mt-4 space-y-1.5">
            {subject.activities.map((activity) => (
              <li
                key={activity.id}
                className="app-card-muted flex min-h-10 items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-sm"
              >
                <span className="min-w-0 truncate">
                  {activity.name}
                  <span className="text-muted ml-2 text-xs">
                    {activityTypeLabel(activity.type)}
                  </span>
                </span>
                {activity.locked ? (
                  <span className="text-muted shrink-0 text-xs">fija</span>
                ) : (
                  <DeleteActivityButton activityId={activity.id} />
                )}
              </li>
            ))}
          </ul>
        </Card>
        <AddActivityForm subjectGradebookId={subject.id} />
      </section>
    </Page>
  );
}
