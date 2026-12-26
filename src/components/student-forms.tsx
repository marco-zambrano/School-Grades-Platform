"use client";

import { useActionState, useState } from "react";
import { addStudent, addStudentsBulk, type ActionState } from "@/app/actions";
import { Button } from "./ui";

type State = ActionState & { ok?: boolean; added?: number };

export function AddStudentForm({ courseId }: { courseId: string }) {
  const [state, formAction] = useActionState<State, FormData>(
    async (_previous, formData) =>
      (await addStudent(courseId, formData)) ?? {},
    {},
  );
  const [bulk, setBulk] = useState(false);

  return (
    <div>
      <form
        action={formAction}
        className="flex flex-col gap-2.5 sm:flex-row sm:items-end"
      >
        <label className="block flex-1">
          <span className="sr-only">Nombre completo</span>
          <input
            name="fullName"
            required
            placeholder="Apellidos y nombres"
            className="form-control w-full rounded-xl px-3.5 py-2.5"
          />
        </label>
        <Button type="submit">Añadir</Button>
      </form>
      {state?.error ? (
        <p className="text-danger mt-2 text-sm font-semibold">{state.error}</p>
      ) : null}

      <div className="mt-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={bulk}
          onClick={() => setBulk((open) => !open)}
        >
          <span aria-hidden="true">{bulk ? "⌃" : "⌄"}</span>
          Pegar la nómina completa
        </Button>
        {bulk ? (
          <div className="animate-unfold mt-3">
            <BulkStudentForm courseId={courseId} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function BulkStudentForm({ courseId }: { courseId: string }) {
  const [state, formAction] = useActionState<State, FormData>(
    async (_previous, formData) =>
      (await addStudentsBulk(courseId, formData)) ?? {},
    {},
  );

  return (
    <form action={formAction} className="space-y-3">
      <label className="block">
        <span className="text-muted mb-1.5 block text-xs">
          Un estudiante por línea. Se ignora la numeración que venga pegada.
        </span>
        <textarea
          name="names"
          rows={6}
          required
          placeholder={"PÉREZ LÓPEZ ANA MARÍA\nGARCÍA TORRES LUIS ANDRÉS\nMORA VERA CARLA SOFÍA"}
          className="form-control w-full resize-y rounded-xl px-3.5 py-2.5 text-sm"
        />
      </label>
      {state?.error ? (
        <p className="text-danger text-sm font-semibold">{state.error}</p>
      ) : null}
      {state?.ok ? (
        <p className="text-accent text-sm font-semibold">
          Se añadieron {state.added} estudiantes.
        </p>
      ) : null}
      <Button type="submit" variant="secondary">
        Añadir la lista
      </Button>
    </form>
  );
}
