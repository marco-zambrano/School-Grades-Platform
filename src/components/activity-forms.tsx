"use client";

import { useState, useTransition } from "react";
import { addActivity, deleteActivity } from "@/app/actions";
import { Button, Field, FormError } from "./ui";

export function AddActivityForm({
  gradebookId,
  onAdded,
}: {
  gradebookId: string;
  onAdded: (activityId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Añadir actividad
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-2.5"
      action={(formData) =>
        startTransition(async () => {
          const result = await addActivity(gradebookId, formData);
          if (!result.id) return setError(result.error ?? "");
          setError("");
          setOpen(false);
          onAdded(result.id);
        })
      }
    >
      <Field label="Nombre de la actividad" name="name" required autoFocus autoComplete="off" />
      <FormError>{error}</FormError>
      <Button type="submit" name="type" value="INDIVIDUAL" disabled={pending}>
        Guardar como individual
      </Button>
      <Button type="submit" name="type" value="GRUPAL" disabled={pending}>
        Guardar como grupal
      </Button>
      <Button variant="secondary" onClick={() => setOpen(false)}>
        No añadir
      </Button>
    </form>
  );
}

export function DeleteActivity({
  activityId,
  name,
  onDeleted,
}: {
  activityId: string;
  name: string;
  onDeleted: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  if (!asking) {
    return (
      <Button variant="text" className="mt-4" onClick={() => setAsking(true)}>
        Quitar la actividad {name}
      </Button>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <p className="font-medium text-low">Se borran también todas sus notas.</p>
      <Button variant="secondary" onClick={() => setAsking(false)}>
        No quitar
      </Button>
      <Button
        variant="danger"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await deleteActivity(activityId);
            if (result?.error) setError(result.error);
            else onDeleted();
          })
        }
      >
        Sí, quitar {name}
      </Button>
      <FormError>{error}</FormError>
    </div>
  );
}
