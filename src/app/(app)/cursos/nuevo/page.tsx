import { connection } from "next/server";
import { CourseForm } from "@/components/course-forms";
import { ButtonLink, Card, EmptyState, Page, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function NewCoursePage() {
  await connection();
  const user = await requireTeacher();
  const years = await prisma.schoolYear.findMany({
    where: { teacherId: user.id },
    orderBy: { label: "desc" },
    select: { id: true, label: true },
  });

  return (
    <Page>
      <div className="mx-auto max-w-xl">
        <PageHeader
          title="Nuevo curso"
          subtitle="Al crearlo se preparan los tres trimestres con sus siete materias."
          backHref="/"
          backLabel="Mis cursos"
        />
        {years.length === 0 ? (
          <EmptyState
            title="Primero cree un año lectivo"
            description="Los cursos se organizan dentro de un año lectivo."
          >
            <ButtonLink href="/anos-lectivos/nuevo" variant="primary">
              Crear año lectivo
            </ButtonLink>
          </EmptyState>
        ) : (
          <Card className="p-5 sm:p-6">
            <CourseForm years={years} />
          </Card>
        )}
      </div>
    </Page>
  );
}
