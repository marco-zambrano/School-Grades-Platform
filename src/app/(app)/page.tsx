import Link from "next/link";
import { connection } from "next/server";
import { DotPlot } from "@/components/dot-plot";
import { ButtonLink, Page } from "@/components/ui";
import {
  lowText,
  studentsOverview,
  subjectsOverview,
  type SubjectOverview,
} from "@/lib/overview";
import { listCourses, type CourseLink } from "@/lib/queries";
import { loadCourse } from "@/lib/reports";
import { requireTeacher } from "@/lib/session";
import { trimesterLabel } from "@/lib/subjects";

export const dynamic = "force-dynamic";

const MAX_SUPPORT = 6;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Headline({ main, detail }: { main: string; detail: string }) {
  return (
    <h1 className="text-balance text-3xl leading-[1.1] tracking-tight sm:text-[2.67rem]">
      {main} <span className="text-soft">{detail}</span>
    </h1>
  );
}

/** Lo siguiente por hacer: primero la actividad a medias, luego la materia empezada. */
function nextSubject(subjects: SubjectOverview[], studentCount: number) {
  const open = subjects.filter((subject) => subject.next);
  return (
    open.find((subject) => subject.next!.missing < studentCount) ??
    open.find((subject) => subject.missing < subject.expected) ??
    open[0]
  );
}

function headlineFor(course: CourseLink, subjects: SubjectOverview[]) {
  const base = `/cursos/${course.id}`;
  const trimester = trimesterLabel(course.trimester);
  if (course.studentCount === 0) {
    return {
      main: `Falta la lista de estudiantes de ${course.title}.`,
      detail: "Después podrá poner las notas.",
      action: { href: `${base}/estudiantes`, label: "Añadir estudiantes" },
    };
  }
  const subject = nextSubject(subjects, course.studentCount);
  if (!subject?.next) {
    return {
      main: `Están todas las notas del ${trimester}.`,
      detail: `Ya puede revisar las libretas de ${course.title}.`,
      action: { href: `${base}/reportes`, label: "Ver las libretas" },
    };
  }
  const { next } = subject;
  const missing = subjects.reduce((sum, item) => sum + item.missing, 0);
  const expected = subjects.reduce((sum, item) => sum + item.expected, 0);
  const place = `en ${subject.name} de ${course.title}`;
  const href = `${base}/trimestres/${course.trimester}/${subject.code}`;
  const action = { href: `${href}?actividad=${next.id}`, label: "Seguir poniendo notas" };
  const sheet = `${href}/cuadro`;
  if (missing === expected) {
    return {
      main: `${course.title} está listo para las primeras notas.`,
      detail: `Empiece con ${next.name}, en ${subject.name}.`,
      action: { ...action, label: "Empezar a poner notas" },
    };
  }
  if (missing === next.missing) {
    return {
      main: `Le ${missing === 1 ? "falta" : "faltan"} ${plural(missing, "nota", "notas")} para cerrar el trimestre.`,
      detail: `${missing === 1 ? "Es" : "Son"} de ${next.name}, ${place}.`,
      action,
      sheet,
    };
  }
  return {
    main: `Siga con ${next.name}, ${place}.`,
    detail: `Ahí faltan ${plural(next.missing, "nota", "notas")}; para cerrar el trimestre, ${missing.toLocaleString("es-EC")}.`,
    action,
    sheet,
  };
}

function FirstSteps() {
  const steps = [
    ["Elija el grado y el paralelo", "Las materias y los trimestres se preparan solos."],
    ["Escriba la lista de estudiantes", "Uno por uno, o pegando la lista completa."],
    ["Ponga las notas", "El promedio se calcula mientras escribe."],
  ];
  return (
    <section className="flex max-w-3xl flex-col gap-9">
      <Headline main="Empiece por crear su curso." detail="Toma menos de un minuto." />
      <ol className="flex flex-col gap-6">
        {steps.map(([title, detail], index) => (
          <li key={title} className="flex gap-5">
            <span className="w-6 text-xl font-semibold text-soft">{index + 1}</span>
            <span>
              <strong className="text-xl font-semibold">{title}</strong>
              <span className="block text-soft">{detail}</span>
            </span>
          </li>
        ))}
      </ol>
      <ButtonLink href="/cursos/nuevo" variant="primary" large className="self-start">
        Crear mi primer curso
      </ButtonLink>
    </section>
  );
}

export default async function HomePage() {
  await connection();
  const user = await requireTeacher();
  const [main, ...others] = await listCourses(user.id);
  if (!main) {
    return (
      <Page>
        <FirstSteps />
      </Page>
    );
  }

  const course = await loadCourse(user.id, main.id);
  const subjects = subjectsOverview(course, main.trimester);
  const support = studentsOverview(course, main.trimester)
    .filter((student) => student.low.length > 0)
    .sort((a, b) => b.low.length - a.low.length);
  const headline = headlineFor(main, subjects);
  const hasAverages = subjects.some((subject) => subject.averages.length > 0);
  const base = `/cursos/${main.id}`;

  return (
    <Page className="!gap-14">
      <section className="flex max-w-4xl flex-col gap-7">
        <Headline main={headline.main} detail={headline.detail} />
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={headline.action.href} variant="primary" large>
            {headline.action.label}
          </ButtonLink>
          {headline.sheet ? (
            <ButtonLink href={headline.sheet} large>
              Ver el cuadro completo
            </ButtonLink>
          ) : null}
        </div>
      </section>

      {hasAverages ? (
        <div className="flex flex-col gap-12 xl:flex-row xl:gap-16">
          <section className="min-w-0 max-w-4xl flex-1">
            <h2 className="text-2xl">Cómo va {main.title}</h2>
            <p className="mb-5 mt-1 text-soft">
              Cada punto es un estudiante en el {trimesterLabel(main.trimester)}. A la derecha, el
              promedio del curso.
            </p>
            <DotPlot
              subjects={subjects}
              hrefFor={(code) => `${base}/trimestres/${main.trimester}/${code}/cuadro`}
            />
          </section>
          <section className="flex-none xl:w-64">
            <h2 className="text-2xl">Necesitan apoyo</h2>
            {support.length === 0 ? (
              <p className="mt-4 text-soft">Nadie tiene promedios menores a 7.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-4">
                {support.slice(0, MAX_SUPPORT).map((student) => (
                  <li key={student.id}>
                    <strong className="font-semibold">{student.fullName}</strong>
                    <span className="block text-soft">{lowText(student.low)}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href={`${base}/estudiantes`} className="btn btn-text mt-3">
              {support.length > MAX_SUPPORT
                ? `Ver a todos, con ${support.length - MAX_SUPPORT} más`
                : "Ver a todos los estudiantes"}
            </Link>
          </section>
        </div>
      ) : null}

      {others.length > 0 ? (
        <section className="border-t border-line-strong pt-7">
          <h2 className="mb-3 text-2xl">Otros cursos</h2>
          <ul>
            {others.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 border-b py-3 last:border-0"
              >
                <span>
                  <strong className="text-lg font-semibold">{item.title}</strong>
                  <span className="block text-soft">
                    {item.yearLabel}, {plural(item.studentCount, "estudiante", "estudiantes")}
                  </span>
                </span>
                <ButtonLink href={`/cursos/${item.id}`}>Abrir {item.title}</ButtonLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Page>
  );
}
