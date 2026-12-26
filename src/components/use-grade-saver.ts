"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveGrades } from "@/app/actions";
import { parseGradeInput } from "@/lib/grades";

export type GradeCell = { activityId: string; studentId: string };

export type GradeActivity = {
  id: string;
  name: string;
  type: string;
  locked: boolean;
  /** Notas guardadas por estudiante, ya con coma. */
  grades: Record<string, string>;
};

export const isValidGrade = (raw: string) => parseGradeInput(raw).ok;

const DELAY = 500;

export const cellKey = ({ activityId, studentId }: GradeCell) => `${activityId}:${studentId}`;

/**
 * Guarda las notas poco después de escribirlas. Lo pendiente se envía al salir
 * de la página y lo que falla queda a la vista para reintentarlo.
 */
function useGradeSaver() {
  const waiting = useRef(new Map<string, { cell: GradeCell; raw: string }>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sending, setSending] = useState(0);
  const [hasWaiting, setHasWaiting] = useState(false);
  const [failed, setFailed] = useState<Record<string, { cell: GradeCell; raw: string }>>({});

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    const batch = [...waiting.current];
    waiting.current.clear();
    setHasWaiting(false);
    if (batch.length === 0) return;
    setSending((n) => n + 1);
    saveGrades(batch.map(([, item]) => ({ ...item.cell, raw: item.raw })))
      .then(
        (result) => result.ok,
        () => false,
      )
      .then((ok) => {
        setSending((n) => n - 1);
        setFailed((current) => {
          const next = { ...current };
          for (const [key, item] of batch) {
            if (ok) delete next[key];
            else next[key] = item;
          }
          return next;
        });
      });
  }, []);

  const queue = useCallback(
    (cell: GradeCell, raw: string) => {
      waiting.current.set(cellKey(cell), { cell, raw });
      setHasWaiting(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, DELAY);
    },
    [flush],
  );

  function retry() {
    for (const { cell, raw } of Object.values(failed)) queue(cell, raw);
    flush();
  }

  useEffect(() => flush, [flush]);

  const failedCount = Object.keys(failed).length;
  const unsaved = hasWaiting || sending > 0 || failedCount > 0;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      flush();
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, flush]);

  return { queue, retry, busy: hasWaiting || sending > 0, failedCount };
}

/** Lo escrito en esta visita, encima de lo que ya estaba guardado. */
export function useGradeEdits() {
  const { queue, retry, busy, failedCount } = useGradeSaver();
  const [edits, setEdits] = useState<Record<string, string>>({});

  const rawOf = (activity: GradeActivity, studentId: string) =>
    edits[cellKey({ activityId: activity.id, studentId })] ?? activity.grades[studentId] ?? "";

  function store(cell: GradeCell, next: string, previous = "") {
    setEdits((current) => ({ ...current, [cellKey(cell)]: next }));
    // Al pasar de "8" a "85" pudo guardarse el 8: vuelve a quedar la nota anterior.
    queue(cell, isValidGrade(next) ? next : isValidGrade(previous) ? previous : "");
  }

  function saveText(wrong: number) {
    if (busy) return "Guardando…";
    if (failedCount > 0) return "Hay notas sin guardar.";
    if (wrong > 0) return `Falta corregir ${wrong}.`;
    return Object.keys(edits).length > 0
      ? "Todo quedó guardado."
      : "Se guardan solas mientras escribe.";
  }

  return { rawOf, store, saveText, retry, failedCount };
}
