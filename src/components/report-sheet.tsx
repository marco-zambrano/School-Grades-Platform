import { formatGrade, letterEquivalencia } from "@/lib/grades";
import type { StudentReport, TrimesterReport } from "@/lib/reports";
import {
  SKILLS,
  SKILL_MARK_VALUES,
  gradeName,
  trimesterLabel,
  trimesterOrdinal,
  type SkillMark,
  type Subnivel,
} from "@/lib/subjects";

function gradeText(value: number | null, letter: string | null, subnivel: Subnivel) {
  if (subnivel === "BASICA_ELEMENTAL") return letter ?? "—";
  return formatGrade(value);
}

function Paper({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <article
      aria-label={label}
      className="paper mx-auto flex w-full max-w-[46rem] flex-col gap-7 p-5 sm:p-10 print:gap-5"
    >
      {children}
    </article>
  );
}

function SheetHeader({ report, title }: { report: StudentReport; title: string }) {
  const { schoolYear, course, student } = report;
  const place = [schoolYear.amieCode ? `Código AMIE ${schoolYear.amieCode}` : "", schoolYear.district]
    .filter(Boolean)
    .join(", ");
  const details = [
    ["Año básico", gradeName(course.gradeLabel)],
    ["Paralelo", course.parallel],
    ["Jornada", gradeName(schoolYear.jornada)],
    ["Año lectivo", schoolYear.label],
  ].filter(([, value]) => value);

  return (
    <header className="flex flex-col gap-5">
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm">
        <strong className="font-semibold">{schoolYear.institutionName}</strong>
        <span className="text-soft">{place}</span>
      </div>
      <div>
        <p className="text-soft">{title}</p>
        <h2 className="text-[1.9rem] leading-tight tracking-tight">{student.fullName}</h2>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 print:grid-cols-4">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-soft">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

function Signatures({ report }: { report: StudentReport }) {
  const people = [
    [report.teacherName, "Docente"],
    [report.schoolYear.principalName, "Máxima autoridad"],
  ];
  return (
    <div className="avoid-break grid grid-cols-2 gap-10 pt-14 text-sm">
      {people.map(([name, role]) => (
        <div key={role} className="border-t border-edge pt-1.5">
          <p className="min-h-[1.4em] font-medium">{name}</p>
          <p className="text-soft">{role}</p>
        </div>
      ))}
    </div>
  );
}

function SheetSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="avoid-break">
      <h3 className="mb-1.5">{title}</h3>
      {children}
    </section>
  );
}

type Cell = string | number;

/** Tabla sencilla: la primera columna a la izquierda y las demás centradas. */
function SheetTable({ head, rows }: { head?: Cell[]; rows: Cell[][] }) {
  return (
    <table className="table text-sm">
      {head ? (
        <thead>
          <tr>
            {head.map((cell, index) => (
              <th key={index} scope="col" className={index === 0 ? "!pl-0 !text-left" : ""}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
      ) : null}
      <tbody>
        {rows.map(([name, ...cells]) => (
          <tr key={name}>
            <th scope="row" className="!pl-0 !text-left !font-normal">
              {name}
            </th>
            {cells.map((cell, index) => (
              <td key={index} className="font-medium">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SubjectsTable({
  trimester,
  subnivel,
}: {
  trimester: TrimesterReport;
  subnivel: Subnivel;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="table text-sm sm:text-base">
        <thead>
          <tr>
            <th scope="col" className="!pl-0 !text-left">
              Asignatura
            </th>
            <th scope="col" className="!text-right">
              Calificación
            </th>
            <th scope="col" className="w-[45%] !pl-3 !text-left sm:!pl-8">
              Equivalencia
            </th>
          </tr>
        </thead>
        <tbody>
          {trimester.subjects.map((subject) => (
            <tr key={subject.code}>
              <th scope="row" className="!pl-0 !text-left !font-normal">
                {subject.name}
              </th>
              <td className="!text-right font-semibold">
                {gradeText(subject.average, subject.letter, subnivel)}
              </td>
              <td className="!pl-3 sm:!pl-8 !text-left leading-tight text-soft">{subject.equivalencia}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className="!pl-0 !text-left">
              Promedio
            </th>
            <td className="!text-right text-lg">
              {gradeText(trimester.average, trimester.averageLetter, subnivel)}
            </td>
            <td className="!pl-3 sm:!pl-8 !text-left leading-tight">{trimester.equivalencia}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

const trimesterTitle = (number: number) =>
  `Informe de calificaciones, ${trimesterOrdinal(number).toLowerCase()} trimestre`;

/** Encabezado y notas, sin asistencia ni firmas: la muestra de la entrada. */
export function SampleSheet({
  report,
  trimester,
}: {
  report: StudentReport;
  trimester: TrimesterReport;
}) {
  return (
    <Paper label="Ejemplo de una libreta">
      <SheetHeader report={report} title={trimesterTitle(trimester.number)} />
      <SubjectsTable trimester={trimester} subnivel={report.course.subnivel} />
    </Paper>
  );
}

export function TrimesterSheet({
  report,
  trimester,
}: {
  report: StudentReport;
  trimester: TrimesterReport;
}) {
  const { asistencia, acompanamiento } = trimester;

  return (
    <Paper label={`Libreta de ${report.student.fullName}`}>
      <SheetHeader report={report} title={trimesterTitle(trimester.number)} />
      <SubjectsTable trimester={trimester} subnivel={report.course.subnivel} />

      <div className="grid gap-7 sm:grid-cols-2 sm:gap-10 print:grid-cols-2 print:gap-8">
        <SheetSection title="Acompañamiento integral">
          <SheetTable
            head={["Habilidad", "Registro", "Valor"]}
            rows={[
              ...SKILLS.map((skill) => {
                const mark = acompanamiento.marks[skill.field];
                return [
                  skill.name,
                  mark ?? "—",
                  mark ? SKILL_MARK_VALUES[mark as SkillMark] : "—",
                ];
              }),
              ["Total", acompanamiento.letter ?? "—", acompanamiento.total ?? "—"],
            ]}
          />
          {acompanamiento.equivalencia ? (
            <p className="mt-1.5 text-sm text-soft">{acompanamiento.equivalencia}</p>
          ) : null}
        </SheetSection>

        <div className="flex flex-col gap-6 print:gap-4">
          <SheetSection title="Asistencia">
            <SheetTable
              rows={[
                ["Días asistidos", asistencia.diasAsistidos ?? "—"],
                ["Faltas justificadas", asistencia.faltasJustificadas],
                ["Faltas injustificadas", asistencia.faltasInjustificadas],
                ["Atrasos", asistencia.atrasos],
              ]}
            />
          </SheetSection>
          <SheetSection title="Asignaturas cualitativas">
            <SheetTable
              rows={[
                [
                  "Animación a la lectura",
                  trimester.animacionLectura ?? "—",
                  letterEquivalencia(trimester.animacionLectura),
                ],
                [
                  "Computación",
                  trimester.computacion ?? "—",
                  letterEquivalencia(trimester.computacion),
                ],
              ]}
            />
          </SheetSection>
          <SheetSection title="Comportamiento">
            <p className="text-sm">{acompanamiento.descriptivo || "—"}</p>
          </SheetSection>
        </div>
      </div>

      <SheetSection title="Observaciones">
        <p className="min-h-12 text-sm">{trimester.observaciones || "—"}</p>
      </SheetSection>

      <Signatures report={report} />
    </Paper>
  );
}

export function AnnualSheet({ report }: { report: StudentReport }) {
  const { subnivel } = report.course;
  const { annual, trimesters } = report;
  const shortHead = trimesters.map((trimester) => `T${trimester.number}`);

  return (
    <Paper label={`Informe anual de ${report.student.fullName}`}>
      <SheetHeader report={report} title="Informe anual de aprendizajes" />

      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th scope="col" className="!pl-0 !text-left">
                Asignatura
              </th>
              {trimesters.map((trimester) => (
                <th key={trimester.number} scope="col">
                  {trimesterLabel(trimester.number)}
                </th>
              ))}
              <th scope="col">Promedio</th>
              <th scope="col" className="!pl-6 !text-left">
                Equivalencia
              </th>
            </tr>
          </thead>
          <tbody>
            {annual.subjects.map((subject, row) => (
              <tr key={subject.code}>
                <th scope="row" className="!pl-0 !text-left !font-normal">
                  {subject.name}
                </th>
                {trimesters.map((trimester) => (
                  <td key={trimester.number}>
                    {gradeText(
                      trimester.subjects[row].average,
                      trimester.subjects[row].letter,
                      subnivel,
                    )}
                  </td>
                ))}
                <td className="font-semibold">
                  {gradeText(subject.average, subject.letter, subnivel)}
                </td>
                <td className="!pl-6 !text-left text-sm leading-tight text-soft">
                  {subject.equivalencia}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="!pl-0 !text-left">
                Promedio
              </th>
              {trimesters.map((trimester) => (
                <td key={trimester.number}>
                  {gradeText(trimester.average, trimester.averageLetter, subnivel)}
                </td>
              ))}
              <td className="text-lg">
                {gradeText(annual.average, annual.averageLetter, subnivel)}
              </td>
              <td className="!pl-6 !text-left text-sm leading-tight">{annual.equivalencia}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="grid gap-7 sm:grid-cols-2 sm:gap-10 print:grid-cols-2 print:gap-8">
        <SheetSection title="Asignaturas cualitativas">
          <SheetTable
            head={["Asignatura", ...shortHead]}
            rows={[
              ["Animación a la lectura", ...trimesters.map((t) => t.animacionLectura ?? "—")],
              [
                "Acompañamiento integral",
                ...trimesters.map((t) => t.acompanamiento.letter ?? "—"),
              ],
              ["Computación", ...trimesters.map((t) => t.computacion ?? "—")],
            ]}
          />
        </SheetSection>
        <SheetSection title="Asistencia">
          <SheetTable
            head={["Registro", ...shortHead]}
            rows={[
              ["Días asistidos", ...trimesters.map((t) => t.asistencia.diasAsistidos ?? "—")],
              ["Faltas justificadas", ...trimesters.map((t) => t.asistencia.faltasJustificadas)],
              [
                "Faltas injustificadas",
                ...trimesters.map((t) => t.asistencia.faltasInjustificadas),
              ],
              ["Atrasos", ...trimesters.map((t) => t.asistencia.atrasos)],
            ]}
          />
        </SheetSection>
      </div>

      {annual.promoted && annual.nextGrade ? (
        <p className="avoid-break">
          Por lo tanto es promovido/a al <strong>{gradeName(annual.nextGrade)}</strong> año de
          Educación General Básica.
        </p>
      ) : null}

      <SheetSection title="Observaciones">
        <dl className="text-sm">
          {trimesters.map((trimester) => (
            <div key={trimester.number} className="flex gap-4 border-b py-1.5 last:border-0">
              <dt className="w-32 flex-none text-soft">{trimesterLabel(trimester.number)}</dt>
              <dd>{trimester.observaciones || "—"}</dd>
            </div>
          ))}
        </dl>
      </SheetSection>

      <Signatures report={report} />
    </Paper>
  );
}

/** Hoja elegida en la dirección: "1", "2", "3" o "anual". */
export function ReportSheet({ report, sheet }: { report: StudentReport; sheet: string }) {
  const trimester = report.trimesters.find((item) => String(item.number) === sheet);
  return trimester ? (
    <TrimesterSheet report={report} trimester={trimester} />
  ) : (
    <AnnualSheet report={report} />
  );
}
