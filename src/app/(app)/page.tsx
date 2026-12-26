import { connection } from "next/server";
import {
  ButtonLink,
  Card,
  CardLink,
  Chip,
  EmptyState,
  Page,
  PageHeader,
} from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/session";
import { SUBNIVEL_LABELS, isSubnivel } from "@/lib/subjects";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await connection();
  const user = await requireTeacher();
  const years = await prisma.schoolYear.findMany({
    where: { teacherId: user.id },
    orderBy: { label: "desc" },
    include: {
      courses: {
        orderBy: [{ gradeLabel: "asc" }, { parallel: "asc" }],
        include: { _count: { select: { students: true } } },
      },
    },
  });

  const courseCount = years.reduce((total, year) => total + year.courses.length, 0);

  return (
    <Page>
      <PageHeader
        title="Mis cursos"
        subtitle="Elija un curso para abrir la nómina, los trimestres y las libretas."
        meta={
          courseCount > 0 ? (
            <>
              <Chip>
                {years.length} año{years.length === 1 ? "" : "s"} lectivo
                {years.length === 1 ? "" : "s"}
              </Chip>
              <Chip>
                {courseCount} curso{courseCount === 1 ? "" : "s"}
              </Chip>
            </>
          ) : null
        }
        actions={
          <>
            <ButtonLink href="/anos-lectivos/nuevo">Año lectivo</ButtonLink>
            <ButtonLink href="/cursos/nuevo" variant="primary">
              Nuevo curso
            </ButtonLink>
          </>
        }
      />

      {years.length === 0 ? (
        <EmptyState
          title="Todavía no hay cursos"
          description="Cree primero un año lectivo y luego un curso, por ejemplo QUINTO paralelo A."
        >
          <ButtonLink href="/anos-lectivos/nuevo">Crear año lectivo</ButtonLink>
          <ButtonLink href="/cursos/nuevo" variant="primary">
            Crear curso
          </ButtonLink>
        </EmptyState>
      ) : (
        <div className="stagger grid gap-5 lg:grid-cols-2">
          {years.map((year) => (
            <Card key={year.id} className="p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold tracking-tight">
                    {year.label}
                  </h2>
                  {year.institutionName ? (
                    <p className="text-muted mt-0.5 truncate text-xs">
                      {year.institutionName}
                    </p>
                  ) : null}
                </div>
                <Chip>
                  {year.courses.length} curso{year.courses.length === 1 ? "" : "s"}
                </Chip>
              </div>
              {year.courses.length ? (
                <div className="grid gap-2.5">
                  {year.courses.map((course) => (
                    <CardLink
                      key={course.id}
                      href={`/cursos/${course.id}`}
                      title={`${course.gradeLabel} ${course.parallel}`}
                      description={`${
                        isSubnivel(course.subnivel)
                          ? SUBNIVEL_LABELS[course.subnivel]
                          : course.subnivel
                      } · ${course._count.students} estudiante${
                        course._count.students === 1 ? "" : "s"
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-muted rounded-xl border border-dashed p-4 text-sm">
                  Aún no hay cursos en este año lectivo.
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}
