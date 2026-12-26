import Link from "next/link";
import { connection } from "next/server";
import { CourseForm } from "@/components/course-forms";
import { Page, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/session";

export const dynamic = "force-dynamic";

/** De abril en adelante ya se prepara el año que empieza. */
function suggestedYear(today: Date) {
  const start = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
  return `${start}-${start + 1}`;
}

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
      <PageHeader title="Crear un curso" />
      <CourseForm years={years} suggestedYear={suggestedYear(new Date())} />
      <p className="text-soft">
        ¿Quiere llenar primero los datos de la escuela?{" "}
        <Link href="/anos-lectivos/nuevo" className="font-medium text-ink underline underline-offset-4">
          Crear solo el año lectivo
        </Link>
      </p>
    </Page>
  );
}
