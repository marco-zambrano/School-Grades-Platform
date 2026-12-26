import { connection } from "next/server";
import { SchoolYearForm } from "@/components/course-forms";
import { BackLink, Page, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function NewSchoolYearPage() {
  await connection();
  return (
    <Page>
      <div className="-mb-4 -ml-2">
        <BackLink href="/cursos/nuevo">Volver a crear un curso</BackLink>
      </div>
      <PageHeader
        title="Crear un año lectivo"
        subtitle="Estos datos encabezan y firman las libretas de todos los cursos del año."
      />
      <div className="max-w-2xl">
        <SchoolYearForm />
      </div>
    </Page>
  );
}
