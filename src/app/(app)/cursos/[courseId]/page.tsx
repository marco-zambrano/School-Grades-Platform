import Link from "next/link";
import { connection } from "next/server";
import { StudentRoster } from "@/components/student-roster";
import {
  ButtonLink,
  Card,
  Chip,
  Page,
  PageHeader,
  SectionHeading,
} from "@/components/ui";
import { getOwnedCourse } from "@/lib/queries";
import { requireTeacher } from "@/lib/session";
import {
  SUBJECTS,
  SUBNIVEL_LABELS,
  courseTitle,
  isSubnivel,
  trimesterLabel,
} from "@/lib/subjects";

export const dynamic = "force-dynamic";

export default async function CoursePage({
  params,
}: PageProps<"/cursos/[courseId]">) {
  const { courseId } = await params;
  await connection();
  const user = await requireTeacher();
  const course = await getOwnedCourse(user.id, courseId);
  const subnivel = isSubnivel(course.subnivel) ? course.subnivel : null;

  return (
    <Page>
      <PageHeader
        title={courseTitle(
          course.gradeLabel,
          course.parallel,
          course.schoolYear.label,
        )}
        subtitle="Abra una materia para registrar notas, o la libreta para imprimir el informe."
        backHref="/"
        backLabel="Mis cursos"
        meta={
          <>
            {subnivel ? <Chip tone="accent">{SUBNIVEL_LABELS[subnivel]}</Chip> : null}
            <Chip>
              {course.students.length} estudiante
              {course.students.length === 1 ? "" : "s"}
            </Chip>
          </>
        }
        actions={
          <>
            <ButtonLink href={`/cursos/${course.id}/ajustes`}>Ajustes</ButtonLink>
            <a
              href={`/api/cursos/${course.id}/exportar`}
              className="btn btn-secondary min-h-11 rounded-xl px-4 text-[0.95rem]"
            >
              Exportar Excel
            </a>
            <ButtonLink
              href={`/cursos/${course.id}/reportes`}
              variant="primary"
            >
              Libretas
            </ButtonLink>
          </>
        }
      />

      <section className="mb-8">
        <SectionHeading
          title="Trimestres"
          description="Cada trimestre tiene las siete materias y su registro de acompañamiento."
        />
        <div className="stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {course.trimesters.map((trimester) => (
            <Card key={trimester.id} className="flex flex-col p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold tracking-tight">
                  {trimesterLabel(trimester.number)}
                </h3>
                <Link
                  href={`/cursos/${course.id}/trimestres/${trimester.number}/registro`}
                  transitionTypes={["nav-forward"]}
                  className="text-accent text-xs font-semibold hover:underline"
                >
                  Registro →
                </Link>
              </div>
              <div className="grid gap-1.5">
                {SUBJECTS.map((subject) => (
                  <Link
                    key={subject.code}
                    href={`/cursos/${course.id}/trimestres/${trimester.number}/${subject.code}`}
                    transitionTypes={["nav-forward"]}
                    className="btn btn-secondary min-h-10 justify-between rounded-lg px-3 text-sm"
                  >
                    <span className="truncate">{subject.name}</span>
                    <span aria-hidden="true" className="text-muted">
                      →
                    </span>
                  </Link>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </section>

      <StudentRoster courseId={course.id} students={course.students} />
    </Page>
  );
}
