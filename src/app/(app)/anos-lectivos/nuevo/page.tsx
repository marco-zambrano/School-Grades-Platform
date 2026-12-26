import { connection } from "next/server";
import { SchoolYearForm } from "@/components/course-forms";
import { Card, Page, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function NewSchoolYearPage() {
  await connection();
  return (
    <Page>
      <div className="mx-auto max-w-xl">
        <PageHeader
          title="Nuevo año lectivo"
          subtitle="El período en el que organizará sus cursos y sus libretas."
          backHref="/"
          backLabel="Mis cursos"
        />
        <Card className="p-5 sm:p-6">
          <SchoolYearForm />
        </Card>
      </div>
    </Page>
  );
}
