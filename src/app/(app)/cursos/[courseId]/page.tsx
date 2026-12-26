import { connection } from "next/server";
import {
  ButtonLink,
  EmptyState,
  Low,
  Page,
  PageHeader,
  Progress,
  SegLinks,
  buttonClass,
} from "@/components/ui";
import { formatGrade, isInDifficulty } from "@/lib/grades";
import { subjectsOverview } from "@/lib/overview";
import { listCourses, parseTrimester } from "@/lib/queries";
import { loadCourse } from "@/lib/reports";
import { requireTeacher } from "@/lib/session";
import { TRIMESTERS, courseTitle, trimesterLabel } from "@/lib/subjects";

export const dynamic = "force-dynamic";

export default async function CoursePage({
  params,
  searchParams,
}: PageProps<"/cursos/[courseId]">) {
  const { courseId } = await params;
  const { trimestre } = await searchParams;
  await connection();
  const user = await requireTeacher();
  const course = await loadCourse(user.id, courseId);
  const base = `/cursos/${course.id}`;
  const title = courseTitle(course.gradeLabel, course.parallel, course.schoolYear.label);

  if (course.students.length === 0) {
    return (
      <Page>
        <PageHeader title="Materias" subtitle={title} />
        <EmptyState
          title="Primero escriba la lista de estudiantes"
          description="Las siete materias ya están preparadas. Con la lista podrá poner las notas."
        >
          <ButtonLink href={`${base}/estudiantes`} variant="primary" large>
            Añadir estudiantes
          </ButtonLink>
        </EmptyState>
      </Page>
    );
  }

  const links = await listCourses(user.id);
  const trimester =
    parseTrimester(trimestre) ?? links.find((link) => link.id === course.id)?.trimester ?? 1;
  const subjects = subjectsOverview(course, trimester);
  // Un solo botón verde: la materia por la que conviene seguir.
  const nextCode = (
    subjects.find((s) => s.missing > 0 && s.missing < s.expected) ??
    subjects.find((s) => s.missing > 0)
  )?.code;

  return (
    <Page>
      <PageHeader
        title="Materias"
        subtitle={title}
        actions={
          <SegLinks
            label="Trimestre"
            items={TRIMESTERS.map((number) => ({
              href: `${base}?trimestre=${number}`,
              label: trimesterLabel(number),
              active: number === trimester,
            }))}
          />
        }
      />

      <table className="table subjects">
        <thead>
          <tr>
            <th scope="col">Materia</th>
            <th scope="col">Notas puestas</th>
            <th scope="col">Promedio</th>
            <th scope="col">Menores a 7</th>
            <th scope="col">
              <span className="sr-only">Abrir</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {subjects.map((subject) => {
            const empty = subject.missing === subject.expected;
            return (
              <tr key={subject.code}>
                <th scope="row" className="text-lg">
                  {subject.name}
                </th>
                <td>
                  <span className="mb-1.5 block">
                    {empty
                      ? "Sin notas"
                      : subject.missing === 0
                        ? "Completas"
                        : `Faltan ${subject.missing} de ${subject.expected}`}
                  </span>
                  <Progress
                    value={1 - subject.missing / subject.expected}
                    active={subject.missing > 0}
                  />
                </td>
                <td className="text-lg font-semibold">
                  <span className="mr-2 text-sm font-normal text-soft md:hidden">Promedio</span>
                  {isInDifficulty(subject.average) ? (
                    <Low>{formatGrade(subject.average)}</Low>
                  ) : (
                    formatGrade(subject.average)
                  )}
                </td>
                <td>
                  <span className="mr-2 text-sm text-soft md:hidden">Menores a 7</span>
                  {subject.averages.length === 0
                    ? "—"
                    : subject.lowCount === 0
                      ? "Ninguno"
                      : subject.lowCount}
                  {subject.lowCount > 0 ? (
                    <span className="hidden md:inline">
                      {subject.lowCount === 1 ? " estudiante" : " estudiantes"}
                    </span>
                  ) : null}
                </td>
                <td>
                  <ButtonLink
                    href={`${base}/trimestres/${trimester}/${subject.code}`}
                    variant={subject.code === nextCode ? "primary" : "secondary"}
                    aria-label={`${subject.missing > 0 ? "Poner notas" : "Ver notas"} de ${subject.name}`}
                    className="w-full whitespace-nowrap"
                  >
                    {subject.missing > 0 ? "Poner notas" : "Ver notas"}
                  </ButtonLink>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <ul className="flex flex-col gap-6">
        <li className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-soft">
            La asistencia, el comportamiento y las observaciones del {trimesterLabel(trimester)} también
            salen en la libreta.
          </p>
          <ButtonLink href={`${base}/trimestres/${trimester}/registro`}>
            Asistencia y comportamiento
          </ButtonLink>
        </li>
        <li className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-soft">
            Puede guardar una copia de todo el curso, con los tres trimestres, para abrirla en
            Excel.
          </p>
          <a href={`/api/cursos/${course.id}/exportar`} className={buttonClass("secondary")}>
            Guardar en Excel
          </a>
        </li>
      </ul>
    </Page>
  );
}
