"use client";

import { useActionState, useState, useTransition } from "react";
import { addActivity, deleteActivity, type ActionState } from "@/app/actions";
import { Button, SelectField } from "./ui";

export function AddActivityForm({
  subjectGradebookId,
}: {
  subjectGradebookId: string;
}) {
  const action = addActivity.bind(null, subjectGradebookId);
  const [state, formAction] = useActionState<ActionState, FormData>(
    async (_prev, formData) => {
      return (await action(formData)) ?? {};
    },
    {},
  );

  return (
    <form
      action={formAction}
      className="app-card rounded-2xl border-dashed p-5 sm:p-6"
    >
      <h3 className="text-lg font-semibold tracking-tight">Añadir aporte</h3>
      <p className="text-muted mt-1 text-sm">
        Cada aporte es una columna de notas. Use el nombre que usa en clase.
      </p>
      <div className="mt-4 grid gap-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Nombre</span>
          <input
            name="name"
            required
            placeholder="Ej. Comprensión lectora 2"
            className="form-control w-full rounded-xl px-3.5 py-2.5"
          />
        </label>
        <SelectField
          label="Tipo"
          name="type"
          defaultValue="INDIVIDUAL"
          options={[
            { value: "INDIVIDUAL", label: "Actividad individual" },
            { value: "GRUPAL", label: "Actividad grupal" },
          ]}
        />
      </div>
      {state?.error ? (
        <p className="text-danger mt-3 text-sm font-semibold">{state.error}</p>
      ) : null}
      <div className="mt-4">
        <Button type="submit">Guardar aporte</Button>
      </div>
    </form>
  );
}

export function DeleteActivityButton({ activityId }: { activityId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="text-right">
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(async () => {
          const result = await deleteActivity(activityId);
          setError(result?.error ?? "");
        })}
        className="btn btn-danger min-h-8 rounded-lg px-2 text-sm disabled:opacity-55"
      >
        {pending ? "Eliminando…" : "Eliminar"}
      </button>
      {error ? <p className="text-danger mt-1 text-xs font-semibold">{error}</p> : null}
    </div>
  );
}
