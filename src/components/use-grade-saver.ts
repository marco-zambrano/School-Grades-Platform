"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveGrade } from "@/app/actions";

export type GradeCell = { activityId: string; studentId: string };

const DELAY = 500;

export const cellKey = ({ activityId, studentId }: GradeCell) => `${activityId}:${studentId}`;

/**
 * Guarda las notas poco después de escribirlas. Lo pendiente se envía al salir
 * de la página y lo que falla queda a la vista para reintentarlo.
 */
export function useGradeSaver() {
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
    for (const [key, item] of batch) {
      setSending((n) => n + 1);
      saveGrade({ ...item.cell, raw: item.raw })
        .then(
          (result) => result.ok,
          () => false,
        )
        .then((ok) => {
          setSending((n) => n - 1);
          setFailed((current) => {
            const next = { ...current };
            if (ok) delete next[key];
            else next[key] = item;
            return next;
          });
        });
    }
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
