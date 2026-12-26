"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { saveGrade } from "@/app/actions";

type Status = "idle" | "saving" | "saved" | "error";

/** Mueve el foco con las flechas, como en una hoja de cálculo. */
function moveFocus(row: number, col: number, rowDelta: number, colDelta: number) {
  const target = document.querySelector<HTMLInputElement>(
    `[data-cell="${row + rowDelta}-${col + colDelta}"]`,
  );
  if (target) {
    target.focus();
    target.select();
  }
}

export function GradeInput({
  activityId,
  studentId,
  initial,
  row,
  col,
  label,
}: {
  activityId: string;
  studentId: string;
  initial: number | null;
  row: number;
  col: number;
  label: string;
}) {
  const [raw, setRaw] = useState(initial === null ? "" : String(initial));
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function persist(next: string) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      startTransition(async () => {
        setStatus("saving");
        const result = await saveGrade({ activityId, studentId, raw: next });
        if (result.ok) {
          setStatus("saved");
          setMessage("");
        } else {
          setStatus("error");
          setMessage(result.error);
        }
      });
    }, 400);
  }

  const ring =
    status === "error"
      ? "border-[var(--danger)]"
      : status === "saved"
        ? "border-[color-mix(in_srgb,var(--accent)_60%,var(--border-strong))]"
        : "";

  return (
    <div>
      <input
        inputMode="decimal"
        value={raw}
        aria-label={label}
        aria-invalid={status === "error"}
        data-cell={`${row}-${col}`}
        onChange={(event) => {
          setRaw(event.target.value);
          setStatus("idle");
          persist(event.target.value);
        }}
        onFocus={(event) => event.target.select()}
        onBlur={() => persist(raw)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === "ArrowDown") {
            event.preventDefault();
            moveFocus(row, col, 1, 0);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            moveFocus(row, col, -1, 0);
          }
        }}
        className={`form-control w-16 rounded-lg px-2 py-2 text-center text-base tabular-nums ${ring}`}
        placeholder="—"
      />
      {status === "error" ? (
        <p className="text-danger animate-rise mt-1 max-w-28 text-xs font-semibold">
          {message}
        </p>
      ) : null}
    </div>
  );
}
