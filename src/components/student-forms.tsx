"use client";

import { useActionState, useState } from "react";
import { addStudent, addStudentsBulk, type ActionState } from "@/app/actions";
import { Button, Field, FormError, FormSaved, Panel, TextAreaField } from "./ui";

type State = ActionState & { ok?: boolean; added?: number };

export function AddStudents({
  courseId,
  startWithList,
}: {
  courseId: string;
  startWithList: boolean;
}) {
  const [asList, setAsList] = useState(startWithList);
  const [state, formAction, pending] = useActionState<State, FormData>(
    (_previous, formData) =>
      asList ? addStudentsBulk(courseId, formData) : addStudent(courseId, formData),
    {},
  );

  return (
    <Panel className="w-full flex-none sm:max-w-[26rem] xl:w-[20rem]">
      <h2 className="mb-4 text-2xl">Añadir a la lista</h2>
      <form action={formAction} className="flex flex-col gap-4">
        {asList ? (
          <TextAreaField
            key="list"
            label="Un nombre en cada línea"
            name="names"
            rows={8}
            required
            hint="Si la lista viene numerada, los números se quitan solos."
          />
        ) : (
          <Field
            key="one"
            label="Apellidos y nombres"
            name="fullName"
            required
            autoComplete="off"
          />
        )}
        <FormError>{state.error}</FormError>
        <FormSaved>
          {state.added
            ? state.added === 1
              ? "Se añadió 1 estudiante."
              : `Se añadieron ${state.added} estudiantes.`
            : null}
        </FormSaved>
        <Button type="submit" disabled={pending}>
          {asList ? "Añadir todos" : "Añadir estudiante"}
        </Button>
        <Button variant="text" type="button" onClick={() => setAsList(!asList)}>
          {asList ? "Escribir uno por uno" : "Pegar una lista completa"}
        </Button>
      </form>
    </Panel>
  );
}
