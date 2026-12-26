import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  CountInput,
  LetterSelect,
  ObservationsInput,
  SkillSelect,
  TrimesterDaysForm,
} from "@/components/record-inputs";
import { Card, Chip, Page, PageHeader, SectionHeading } from "@/components/ui";
import {
  acompanamientoLetter,
  acompanamientoTotal,
  comportamientoDescriptivo,
  diasAsistidos,
  letterEquivalencia,
  type SkillMarks,
} from "@/lib/grades";
import { getOwnedTrimester } from "@/lib/queries";
import { requireTeacher } from "@/lib/session";
import {
  SKILLS,
  SKILL_MARKS,
  SKILL_MARK_LABELS,
  courseShortTitle,
  trimesterLabel,
} from "@/lib/subjects";

export const dynamic = "force-dynamic";

const SKILL_GROUPS = ["Cognitivas", "Sociales", "Emocionales"] as const;

export default async function RegistroPage({
  params,
}: PageProps<"/cursos/[courseId]/trimestres/[trimester]/registro">) {
  const { courseId, trimester: trimesterParam } = await params;
  const trimesterNumber = Number(trimesterParam);
  if (
    !Number.isInteger(trimesterNumber) ||
    trimesterNumber < 1 ||
    trimesterNumber > 3
  ) {
    notFound();
  }

  await connection();
  const user = await requireTeacher();
  const trimester = await getOwnedTrimester(user.id, courseId, trimesterNumber);
  const { course } = trimester;
  const recordOf = new Map(
    trimester.records.map((record) => [record.studentId, record]),
  );

  function marksOf(studentId: string): SkillMarks {
    const record = recordOf.get(studentId);
    const marks: SkillMarks = {};
    for (const skill of SKILLS) {
      const value = record?.[skill.field];
      marks[skill.field] = typeof value === "string" ? value : null;
    }
    return marks;
  }

  if (course.students.length === 0) {
    return (
      <Page>
        <PageHeader
          title="Registro del trimestre"
          backHref={`/cursos/${courseId}`}
          backLabel="Volver al curso"
        />
        <Card className="border-dashed p-8 text-center">
          <p className="text-muted text-sm">
            Añada estudiantes a la nómina para registrar asistencia y
            acompañamiento.
          </p>
        </Card>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title="Registro del trimestre"
        subtitle="Asistencia, acompañamiento integral, asignaturas cualitativas y observaciones. Todo se guarda solo."
        backHref={`/cursos/${courseId}`}
        backLabel="Volver al curso"
        meta={
          <>
            <Chip>{courseShortTitle(course.gradeLabel, course.parallel)}</Chip>
            <Chip>{trimesterLabel(trimesterNumber)}</Chip>
          </>
        }
      />

      <section className="mb-8">
        <SectionHeading
          title="Asistencia"
          description="Los días asistidos se calculan restando las faltas a los días laborables."
        />
        <Card className="p-4 sm:p-5">
          <TrimesterDaysForm
            courseId={courseId}
            trimesterNumber={trimesterNumber}
            initial={trimester.totalDays}
          />
        </Card>
        <div className="app-card mt-4 overflow-x-auto rounded-2xl">
          <table className="grade-table text-sm">
            <thead>
              <tr>
                <th className="sticky-name min-w-56 p-3 text-left text-xs font-semibold uppercase tracking-wide">
                  Estudiante
                </th>
                <th className="min-w-24 p-3 text-center text-xs font-semibold uppercase tracking-wide">
                  Faltas justificadas
                </th>
                <th className="min-w-24 p-3 text-center text-xs font-semibold uppercase tracking-wide">
                  Faltas injustificadas
                </th>
                <th className="min-w-20 p-3 text-center text-xs font-semibold uppercase tracking-wide">
                  Atrasos
                </th>
                <th className="min-w-24 p-3 text-center text-xs font-semibold uppercase tracking-wide">
                  Días asistidos
                </th>
              </tr>
            </thead>
            <tbody>
              {course.students.map((student) => {
                const record = recordOf.get(student.id);
                const justificadas = record?.faltasJustificadas ?? 0;
                const injustificadas = record?.faltasInjustificadas ?? 0;
                return (
                  <tr key={student.id}>
                    <th
                      scope="row"
                      className="sticky-name p-3 text-left text-sm font-medium"
                    >
                      {student.fullName}
                    </th>
                    <td className="p-2 text-center">
                      <div className="flex justify-center">
                        <CountInput
                          studentId={student.id}
                          trimesterNumber={trimesterNumber}
                          field="faltasJustificadas"
                          initial={justificadas}
                          label={`Faltas justificadas de ${student.fullName}`}
                        />
                      </div>
                    </td>
                    <td className="p-2 text-center">
                      <div className="flex justify-center">
                        <CountInput
                          studentId={student.id}
                          trimesterNumber={trimesterNumber}
                          field="faltasInjustificadas"
                          initial={injustificadas}
                          label={`Faltas injustificadas de ${student.fullName}`}
                        />
                      </div>
                    </td>
                    <td className="p-2 text-center">
                      <div className="flex justify-center">
                        <CountInput
                          studentId={student.id}
                          trimesterNumber={trimesterNumber}
                          field="atrasos"
                          initial={record?.atrasos ?? 0}
                          label={`Atrasos de ${student.fullName}`}
                        />
                      </div>
                    </td>
                    <td className="app-card-sunken p-3 text-center font-semibold tabular-nums">
                      {diasAsistidos(
                        trimester.totalDays,
                        justificadas,
                        injustificadas,
                      ) ?? "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-8">
        <SectionHeading
          title="Acompañamiento integral"
          description={`Escala: ${SKILL_MARKS.map(
            (mark) => `${mark} = ${SKILL_MARK_LABELS[mark].toLowerCase()}`,
          ).join(", ")}.`}
        />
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
                {SKILL_GROUPS.map((group) => (
                  <th
                    key={group}
                    colSpan={SKILLS.filter((skill) => skill.group === group).length}
                    className="p-2 text-center text-xs font-semibold uppercase tracking-wide"
                  >
                    {group}
                  </th>
                ))}
                <th
                  colSpan={3}
                  className="p-2 text-center text-xs font-semibold uppercase tracking-wide"
                >
                  Resultado
                </th>
              </tr>
              <tr>
                {SKILLS.map((skill) => (
                  <th
                    key={skill.field}
                    className="min-w-16 p-2 text-center align-bottom text-[0.7rem] font-medium leading-tight"
                  >
                    {skill.name}
                  </th>
                ))}
                <th className="min-w-16 p-2 text-center align-bottom text-xs font-medium">
                  Total
                </th>
                <th className="min-w-16 p-2 text-center align-bottom text-xs font-medium">
                  Letra
                </th>
                <th className="min-w-64 p-2 text-left align-bottom text-xs font-medium">
                  Comportamiento descriptivo
                </th>
              </tr>
            </thead>
            <tbody>
              {course.students.map((student) => {
                const marks = marksOf(student.id);
                const letter = acompanamientoLetter(marks);
                return (
                  <tr key={student.id}>
                    <th
                      scope="row"
                      className="sticky-name p-3 text-left text-sm font-medium"
                    >
                      {student.fullName}
                    </th>
                    {SKILLS.map((skill) => (
                      <td key={skill.field} className="p-1.5">
                        <SkillSelect
                          studentId={student.id}
                          trimesterNumber={trimesterNumber}
                          field={skill.field}
                          initial={marks[skill.field] ?? null}
                          label={`${skill.name} de ${student.fullName}`}
                        />
                      </td>
                    ))}
                    <td className="app-card-sunken p-2 text-center tabular-nums">
                      {acompanamientoTotal(marks) ?? "—"}
                    </td>
                    <td className="app-card-sunken p-2 text-center font-semibold">
                      {letter ?? "—"}
                    </td>
                    <td className="app-card-sunken text-muted p-2 text-xs leading-snug">
                      {comportamientoDescriptivo(marks) || "—"}
                      {letter ? (
                        <span className="mt-1 block font-semibold">
                          {letterEquivalencia(letter)}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <SectionHeading
          title="Cualitativas y observaciones"
          description="Animación a la lectura y computación se informan con letras; la observación se imprime en la libreta."
        />
        <div className="app-card overflow-x-auto rounded-2xl">
          <table className="grade-table text-sm">
            <thead>
              <tr>
                <th className="sticky-name min-w-56 p-3 text-left text-xs font-semibold uppercase tracking-wide">
                  Estudiante
                </th>
                <th className="min-w-28 p-3 text-center text-xs font-semibold uppercase tracking-wide">
                  Animación a la lectura
                </th>
                <th className="min-w-24 p-3 text-center text-xs font-semibold uppercase tracking-wide">
                  Computación
                </th>
                <th className="min-w-80 p-3 text-left text-xs font-semibold uppercase tracking-wide">
                  Observaciones
                </th>
              </tr>
            </thead>
            <tbody>
              {course.students.map((student) => {
                const record = recordOf.get(student.id);
                return (
                  <tr key={student.id}>
                    <th
                      scope="row"
                      className="sticky-name p-3 text-left text-sm font-medium"
                    >
                      {student.fullName}
                    </th>
                    <td className="p-1.5">
                      <LetterSelect
                        studentId={student.id}
                        trimesterNumber={trimesterNumber}
                        field="animacionLectura"
                        initial={record?.animacionLectura ?? null}
                        label={`Animación a la lectura de ${student.fullName}`}
                      />
                    </td>
                    <td className="p-1.5">
                      <LetterSelect
                        studentId={student.id}
                        trimesterNumber={trimesterNumber}
                        field="computacion"
                        initial={record?.computacion ?? null}
                        label={`Computación de ${student.fullName}`}
                      />
                    </td>
                    <td className="p-1.5">
                      <ObservationsInput
                        studentId={student.id}
                        trimesterNumber={trimesterNumber}
                        initial={record?.observaciones ?? ""}
                        label={`Observaciones de ${student.fullName}`}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </Page>
  );
}
