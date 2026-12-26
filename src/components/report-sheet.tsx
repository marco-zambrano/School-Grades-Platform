import {
  SKILLS,
  SKILL_MARK_VALUES,
  trimesterLabel,
  trimesterOrdinal,
  type SkillMark,
} from "@/lib/subjects";
import { letterEquivalencia } from "@/lib/grades";
import type { StudentReport, TrimesterReport } from "@/lib/reports";

function gradeText(
  value: number | null,
  letter: string | null,
  subnivel: string,
) {
  if (subnivel === "BASICA_ELEMENTAL") return letter ?? "";
  return value === null ? "" : value.toFixed(2);
}

function SheetHeader({
  report,
  title,
}: {
  report: StudentReport;
  title: string;
}) {
  const { schoolYear, course, student } = report;
  return (
    <header className="text-center">
      {schoolYear.institutionName ? (
        <p className="text-sm font-semibold uppercase leading-tight">
          {schoolYear.institutionName}
        </p>
      ) : null}
      <p className="text-muted mt-0.5 text-xs">
        {[
          schoolYear.amieCode ? `Código AMIE: ${schoolYear.amieCode}` : "",
          schoolYear.district,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <h2 className="mt-4 text-sm font-bold uppercase tracking-wide">{title}</h2>
      <dl className="mt-4 grid gap-x-6 gap-y-1 text-left text-xs sm:grid-cols-2">
        <div className="sm:col-span-2 flex gap-2">
          <dt className="font-semibold">Estudiante:</dt>
          <dd className="uppercase">{student.fullName}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="font-semibold">Año básico:</dt>
          <dd>{course.gradeLabel}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="font-semibold">Paralelo:</dt>
          <dd>&ldquo;{course.parallel}&rdquo;</dd>
        </div>
        <div className="flex gap-2">
          <dt className="font-semibold">Año lectivo:</dt>
          <dd>{schoolYear.label}</dd>
        </div>
        {schoolYear.jornada ? (
          <div className="flex gap-2">
            <dt className="font-semibold">Jornada:</dt>
            <dd>{schoolYear.jornada}</dd>
          </div>
        ) : null}
      </dl>
    </header>
  );
}

function Signatures({ report }: { report: StudentReport }) {
  return (
    <div className="avoid-break mt-10 grid gap-8 text-center text-xs sm:grid-cols-2">
      <div>
        <p className="border-t pt-1.5 font-semibold">{report.teacherName}</p>
        <p className="text-muted">Docente</p>
      </div>
      <div>
        <p className="border-t pt-1.5 font-semibold">
          {report.schoolYear.principalName || " "}
        </p>
        <p className="text-muted">Máxima autoridad</p>
      </div>
    </div>
  );
}

function SubSection({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`avoid-break ${className}`}>
      <h3 className="app-card-muted border px-3 py-1.5 text-[0.7rem] font-bold uppercase tracking-wide">
        {title}
      </h3>
      {children}
    </section>
  );
}

export function TrimesterSheet({
  report,
  trimester,
}: {
  report: StudentReport;
  trimester: TrimesterReport;
}) {
  const { subnivel } = report.course;
  const { asistencia, acompanamiento } = trimester;

  return (
    <article className="print-sheet app-card mx-auto max-w-3xl rounded-2xl p-6 sm:p-8">
      <SheetHeader
        report={report}
        title={`Informe de calificaciones del ${trimesterOrdinal(
          trimester.number,
        ).toLowerCase()} trimestre`}
      />

      <table className="mt-6 w-full border-collapse text-xs">
        <thead>
          <tr className="app-card-muted">
            <th className="border px-3 py-2 text-left font-semibold">
              Asignaturas
            </th>
            <th className="border px-3 py-2 text-center font-semibold">
              Calificación
            </th>
            <th className="border px-3 py-2 text-left font-semibold">
              Equivalencia
            </th>
          </tr>
        </thead>
        <tbody>
          {trimester.subjects.map((subject) => (
            <tr key={subject.code}>
              <td className="border px-3 py-1.5">{subject.name}</td>
              <td className="border px-3 py-1.5 text-center font-semibold tabular-nums">
                {gradeText(subject.average, subject.letter, subnivel)}
              </td>
              <td className="border px-3 py-1.5">{subject.equivalencia}</td>
            </tr>
          ))}
          <tr className="app-card-muted font-semibold">
            <td className="border px-3 py-1.5">Promedio</td>
            <td className="border px-3 py-1.5 text-center tabular-nums">
              {gradeText(trimester.average, trimester.averageLetter, subnivel)}
            </td>
            <td className="border px-3 py-1.5 font-normal">
              {trimester.equivalencia}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <SubSection title="Acompañamiento integral">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="app-card-muted">
                <th className="border px-2 py-1.5 text-left font-semibold">
                  Habilidad
                </th>
                <th className="border px-2 py-1.5 text-center font-semibold">
                  Registro
                </th>
                <th className="border px-2 py-1.5 text-center font-semibold">
                  Valor
                </th>
              </tr>
            </thead>
            <tbody>
              {SKILLS.map((skill) => {
                const mark = acompanamiento.marks[skill.field] ?? null;
                return (
                  <tr key={skill.field}>
                    <td className="border px-2 py-1">{skill.name}</td>
                    <td className="border px-2 py-1 text-center font-semibold">
                      {mark ?? ""}
                    </td>
                    <td className="border px-2 py-1 text-center tabular-nums">
                      {mark ? SKILL_MARK_VALUES[mark as SkillMark] : ""}
                    </td>
                  </tr>
                );
              })}
              <tr className="app-card-muted font-semibold">
                <td className="border px-2 py-1">Total</td>
                <td className="border px-2 py-1" />
                <td className="border px-2 py-1 text-center tabular-nums">
                  {acompanamiento.total ?? ""}
                </td>
              </tr>
              <tr className="app-card-muted font-semibold">
                <td className="border px-2 py-1">Equivalencia</td>
                <td className="border px-2 py-1 text-center">
                  {acompanamiento.letter ?? ""}
                </td>
                <td className="border px-2 py-1 text-center text-[0.65rem] font-normal">
                  {acompanamiento.equivalencia}
                </td>
              </tr>
            </tbody>
          </table>
        </SubSection>

        <div className="grid gap-5">
          <SubSection title="Comportamiento descriptivo">
            <p className="border border-t-0 px-3 py-2 text-xs leading-relaxed">
              {acompanamiento.descriptivo || " "}
            </p>
          </SubSection>

          <SubSection title="Asistencia">
            <table className="w-full border-collapse border-t-0 text-xs">
              <tbody>
                <tr>
                  <td className="border px-3 py-1">Días asistidos</td>
                  <td className="border px-3 py-1 text-center tabular-nums">
                    {asistencia.diasAsistidos ?? ""}
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-1">Faltas justificadas</td>
                  <td className="border px-3 py-1 text-center tabular-nums">
                    {asistencia.faltasJustificadas}
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-1">Faltas injustificadas</td>
                  <td className="border px-3 py-1 text-center tabular-nums">
                    {asistencia.faltasInjustificadas}
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-1">Atrasos</td>
                  <td className="border px-3 py-1 text-center tabular-nums">
                    {asistencia.atrasos}
                  </td>
                </tr>
              </tbody>
            </table>
          </SubSection>

          <SubSection title="Asignaturas cualitativas">
            <table className="w-full border-collapse border-t-0 text-xs">
              <tbody>
                <tr>
                  <td className="border px-3 py-1">Animación a la lectura</td>
                  <td className="border px-3 py-1 text-center font-semibold">
                    {trimester.animacionLectura ?? ""}
                  </td>
                  <td className="border px-3 py-1 text-[0.65rem]">
                    {letterEquivalencia(trimester.animacionLectura)}
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-1">Computación</td>
                  <td className="border px-3 py-1 text-center font-semibold">
                    {trimester.computacion ?? ""}
                  </td>
                  <td className="border px-3 py-1 text-[0.65rem]">
                    {letterEquivalencia(trimester.computacion)}
                  </td>
                </tr>
              </tbody>
            </table>
          </SubSection>
        </div>
      </div>

      <SubSection title="Observaciones" className="mt-5">
        <p className="min-h-16 border border-t-0 px-3 py-2 text-xs leading-relaxed">
          {trimester.observaciones || " "}
        </p>
      </SubSection>

      <Signatures report={report} />
    </article>
  );
}

export function AnnualSheet({ report }: { report: StudentReport }) {
  const { subnivel } = report.course;
  const { annual, trimesters } = report;

  return (
    <article className="print-sheet app-card mx-auto max-w-3xl rounded-2xl p-6 sm:p-8">
      <SheetHeader report={report} title="Informe anual de aprendizajes" />

      <table className="mt-6 w-full border-collapse text-xs">
        <thead>
          <tr className="app-card-muted">
            <th className="border px-3 py-2 text-left font-semibold">
              Asignaturas
            </th>
            {trimesters.map((trimester) => (
              <th
                key={trimester.number}
                className="border px-2 py-2 text-center font-semibold"
              >
                {trimesterLabel(trimester.number)}
              </th>
            ))}
            <th className="border px-2 py-2 text-center font-semibold">
              Promedio
            </th>
            <th className="border px-3 py-2 text-left font-semibold">
              Equivalencia
            </th>
          </tr>
        </thead>
        <tbody>
          {annual.subjects.map((subject) => (
            <tr key={subject.code}>
              <td className="border px-3 py-1.5">{subject.name}</td>
              {subject.byTrimester.map((value, index) => (
                <td
                  key={index}
                  className="border px-2 py-1.5 text-center tabular-nums"
                >
                  {gradeText(
                    value,
                    subnivel === "BASICA_ELEMENTAL"
                      ? (trimesters[index]?.subjects.find(
                          (s) => s.code === subject.code,
                        )?.letter ?? null)
                      : null,
                    subnivel,
                  )}
                </td>
              ))}
              <td className="border px-2 py-1.5 text-center font-semibold tabular-nums">
                {gradeText(subject.average, subject.letter, subnivel)}
              </td>
              <td className="border px-3 py-1.5">{subject.equivalencia}</td>
            </tr>
          ))}
          <tr className="app-card-muted font-semibold">
            <td className="border px-3 py-1.5">Promedio</td>
            {trimesters.map((trimester) => (
              <td
                key={trimester.number}
                className="border px-2 py-1.5 text-center tabular-nums"
              >
                {gradeText(trimester.average, trimester.averageLetter, subnivel)}
              </td>
            ))}
            <td className="border px-2 py-1.5 text-center tabular-nums">
              {gradeText(annual.average, annual.averageLetter, subnivel)}
            </td>
            <td className="border px-3 py-1.5 font-normal">
              {annual.equivalencia}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <SubSection title="Asignaturas cualitativas">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="app-card-muted">
                <th className="border px-2 py-1.5 text-left font-semibold">
                  Asignatura
                </th>
                {trimesters.map((trimester) => (
                  <th
                    key={trimester.number}
                    className="border px-2 py-1.5 text-center font-semibold"
                  >
                    T{trimester.number}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border px-2 py-1">Animación a la lectura</td>
                {trimesters.map((trimester) => (
                  <td
                    key={trimester.number}
                    className="border px-2 py-1 text-center font-semibold"
                  >
                    {trimester.animacionLectura ?? ""}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="border px-2 py-1">Acompañamiento integral</td>
                {trimesters.map((trimester) => (
                  <td
                    key={trimester.number}
                    className="border px-2 py-1 text-center font-semibold"
                  >
                    {trimester.acompanamiento.letter ?? ""}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="border px-2 py-1">Computación</td>
                {trimesters.map((trimester) => (
                  <td
                    key={trimester.number}
                    className="border px-2 py-1 text-center font-semibold"
                  >
                    {trimester.computacion ?? ""}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </SubSection>

        <SubSection title="Asistencia">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="app-card-muted">
                <th className="border px-2 py-1.5 text-left font-semibold" />
                {trimesters.map((trimester) => (
                  <th
                    key={trimester.number}
                    className="border px-2 py-1.5 text-center font-semibold"
                  >
                    T{trimester.number}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Días asistidos", "diasAsistidos"],
                  ["Faltas justificadas", "faltasJustificadas"],
                  ["Faltas injustificadas", "faltasInjustificadas"],
                  ["Atrasos", "atrasos"],
                ] as const
              ).map(([label, key]) => (
                <tr key={key}>
                  <td className="border px-2 py-1">{label}</td>
                  {trimesters.map((trimester) => (
                    <td
                      key={trimester.number}
                      className="border px-2 py-1 text-center tabular-nums"
                    >
                      {trimester.asistencia[key] ?? ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </SubSection>
      </div>

      {annual.promoted && annual.nextGrade ? (
        <p className="avoid-break mt-5 text-xs leading-relaxed">
          Por lo tanto es promovido/a al <strong>{annual.nextGrade}</strong> año de
          Educación General Básica.
        </p>
      ) : null}

      <SubSection title="Observaciones" className="mt-5">
        <table className="w-full border-collapse text-xs">
          <tbody>
            {trimesters.map((trimester) => (
              <tr key={trimester.number}>
                <td className="w-32 border px-2 py-1 font-semibold">
                  {trimesterLabel(trimester.number)}
                </td>
                <td className="border px-2 py-1 leading-relaxed">
                  {trimester.observaciones || " "}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </SubSection>

      <Signatures report={report} />
    </article>
  );
}
