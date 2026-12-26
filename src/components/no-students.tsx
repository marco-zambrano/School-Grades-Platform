import { BackLink, ButtonLink, EmptyState, Page } from "./ui";

export function NoStudents({
  courseId,
  courseName,
  backHref,
}: {
  courseId: string;
  courseName: string;
  backHref: string;
}) {
  return (
    <Page>
      <BackLink href={backHref}>Todas las materias</BackLink>
      <EmptyState
        title="Primero escriba la lista de estudiantes"
        description={`${courseName} todavía no tiene estudiantes a quienes poner notas.`}
      >
        <ButtonLink href={`/cursos/${courseId}/estudiantes`} variant="primary">
          Añadir estudiantes
        </ButtonLink>
      </EmptyState>
    </Page>
  );
}
