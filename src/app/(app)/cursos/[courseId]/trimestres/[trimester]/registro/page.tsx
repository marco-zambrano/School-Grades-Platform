import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  CountInput,
  LetterSelect,
  ObservationsInput,
  SkillSelect,
  TrimesterDaysForm,
} from "@/components/record-inputs";
import {
  ButtonLink,
  EmptyState,
  Page,
  PageHeader,
  SectionHeading,
  SegLinks,
} from "@/components/ui";
import {
  acompanamientoLetter,
  acompanamientoTotal,
  comportamientoDescriptivo,
  diasAsistidos,
  letterEquivalencia,
  type SkillMarks,
} from "@/lib/grades";
import { getOwnedTrimester, parseTrimester } from "@/lib/queries";
import { requireTeacher } from "@/lib/session";
import {
  SKILLS,
  SKILL_MARKS,
  SKILL_MARK_LABELS,
  TRIMESTERS,
  courseTitle,
  trimesterLabel,
} from "@/lib/subjects";

export const dynamic = "force-dynamic";

const SKILL_GROUPS = ["Cognitivas", "Sociales", "Emocionales"] as const;

export default async function RegistroPage({
  params,
}: PageProps<"/cursos/[courseId]/trimestres/[trimester]/registro">) {
  const { courseId, trimester: trimesterParam } = await params;
  const trimesterNumber = parseTrimester(trimesterParam);
  if (trimesterNumber === null) notFound();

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

  const title = courseTitle(course.gradeLabel, course.parallel, course.schoolYear.label);

  if (course.students.length === 0) {
    return (
      <Page>
        <PageHeader title="Asistencia y comportamiento" subtitle={title} />
        <EmptyState
          title="Primero escriba la lista de estudiantes"
          description="Con la lista podrá registrar la asistencia, el comportamiento y las observaciones."
        >
          <ButtonLink href={`/cursos/${courseId}/estudiantes`} variant="primary">
            Añadir estudiantes
          </ButtonLink>
        </EmptyState>
      </Page>
    );
  }

  return (
    <Page className="!gap-14">
      <PageHeader
        title="Asistencia y comportamiento"
        subtitle={`${title}. Todo se guarda solo y sale en la libreta.`}
        actions={
          <SegLinks
            label="Trimestre"
            items={TRIMESTERS.map((number) => ({
              href: `/cursos/${courseId}/trimestres/${number}/registro`,
              label: trimesterLabel(number),
              active: number === trimesterNumber,
            }))}
          />
        }
      />

      <section>
        <SectionHeading
          title="Asistencia"
          description="Los días asistidos se calculan restando las faltas a los días laborables."
        />
        <TrimesterDaysForm
          courseId={courseId}
          trimesterNumber={trimesterNumber}
          initial={trimester.totalDays}
        />
        <div className="mt-6 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th className="name">
                  Estudiante
                </th>
                <th className="min-w-24">
                  Faltas justificadas
                </th>
                <th className="min-w-24">
                  Faltas injustificadas
                </th>
                <th className="min-w-20">
                  Atrasos
                </th>
                <th className="min-w-24">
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
                      className="name"
                    >
                      {student.fullName}
                    </th>
                    <td>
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
                    <td>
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
                    <td>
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
                    <td className="font-semibold">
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

      <section>
        <SectionHeading
          title="Acompañamiento integral"
          description={`Escala: ${SKILL_MARKS.map(
            (mark) => `${mark} = ${SKILL_MARK_LABELS[mark].toLowerCase()}`,
          ).join(", ")}.`}
        />
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th
                  rowSpan={2}
                  className="name"
                >
                  Estudiante
                </th>
                {SKILL_GROUPS.map((group) => (
                  <th
                    key={group}
                    colSpan={SKILLS.filter((skill) => skill.group === group).length}
                  >
                    {group}
                  </th>
                ))}
                <th
                  colSpan={3}
                >
                  Resultado
                </th>
              </tr>
              <tr>
                {SKILLS.map((skill) => (
                  <th
                    key={skill.field}
                    className="min-w-16"
                  >
                    {skill.name}
                  </th>
                ))}
                <th className="min-w-16">
                  Total
                </th>
                <th className="min-w-16">
                  Letra
                </th>
                <th className="min-w-80 !text-left">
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
                      className="name"
                    >
                      {student.fullName}
                    </th>
                    {SKILLS.map((skill) => (
                      <td key={skill.field}>
                        <SkillSelect
                          studentId={student.id}
                          trimesterNumber={trimesterNumber}
                          field={skill.field}
                          initial={marks[skill.field] ?? null}
                          label={`${skill.name} de ${student.fullName}`}
                        />
                      </td>
                    ))}
                    <td className="group-start">
                      {acompanamientoTotal(marks) ?? "—"}
                    </td>
                    <td className="text-lg font-semibold">
                      {letter ?? "—"}
                    </td>
                    <td className="!text-left text-sm text-soft">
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
          title="Lectura, computación y observaciones"
          description="Animación a la lectura y computación se informan con letras; la observación se imprime en la libreta."
        />
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th className="name">
                  Estudiante
                </th>
                <th className="min-w-28">
                  Animación a la lectura
                </th>
                <th className="min-w-24">
                  Computación
                </th>
                <th className="min-w-80 !text-left">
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
                      className="name"
                    >
                      {student.fullName}
                    </th>
                    <td>
                      <LetterSelect
                        studentId={student.id}
                        trimesterNumber={trimesterNumber}
                        field="animacionLectura"
                        initial={record?.animacionLectura ?? null}
                        label={`Animación a la lectura de ${student.fullName}`}
                      />
                    </td>
                    <td>
                      <LetterSelect
                        studentId={student.id}
                        trimesterNumber={trimesterNumber}
                        field="computacion"
                        initial={record?.computacion ?? null}
                        label={`Computación de ${student.fullName}`}
                      />
                    </td>
                    <td>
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
