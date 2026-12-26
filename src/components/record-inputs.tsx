"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { saveRecordField, updateTrimesterDays } from "@/app/actions";
import {
  LETTER_GRADES,
  SKILL_MARKS,
  SKILL_MARK_LABELS,
} from "@/lib/subjects";

type Status = "idle" | "saving" | "saved" | "error";

type Target = {
  studentId: string;
  trimesterNumber: number;
  field: string;
};

function useAutoSave(target: Target, delay = 400) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function save(raw: string, immediate = false) {
    if (timer.current) clearTimeout(timer.current);
    const run = () =>
      startTransition(async () => {
        setStatus("saving");
        const result = await saveRecordField({ ...target, raw });
        if (result.ok) {
          setStatus("saved");
          setMessage("");
        } else {
          setStatus("error");
          setMessage(result.error);
        }
      });
    if (immediate) run();
    else timer.current = setTimeout(run, delay);
  }

  return { status, message, save };
}

function statusBorder(status: Status) {
  if (status === "error") return "border-[var(--danger)]";
  if (status === "saved")
    return "border-[color-mix(in_srgb,var(--accent)_60%,var(--border-strong))]";
  return "";
}

export function SkillSelect({
  studentId,
  trimesterNumber,
  field,
  initial,
  label,
}: Target & { initial: string | null; label: string }) {
  const [value, setValue] = useState(initial ?? "");
  const { status, save } = useAutoSave({ studentId, trimesterNumber, field });

  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        save(event.target.value, true);
      }}
      className={`form-control w-full min-w-14 rounded-lg px-1.5 py-1.5 text-center text-sm font-semibold ${statusBorder(status)}`}
    >
      <option value="">—</option>
      {SKILL_MARKS.map((mark) => (
        <option key={mark} value={mark} title={SKILL_MARK_LABELS[mark]}>
          {mark}
        </option>
      ))}
    </select>
  );
}

export function LetterSelect({
  studentId,
  trimesterNumber,
  field,
  initial,
  label,
}: Target & { initial: string | null; label: string }) {
  const [value, setValue] = useState(initial ?? "");
  const { status, save } = useAutoSave({ studentId, trimesterNumber, field });

  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        save(event.target.value, true);
      }}
      className={`form-control w-full min-w-16 rounded-lg px-1.5 py-1.5 text-center text-sm font-semibold ${statusBorder(status)}`}
    >
      <option value="">—</option>
      {LETTER_GRADES.map((letter) => (
        <option key={letter} value={letter}>
          {letter}
        </option>
      ))}
    </select>
  );
}

export function CountInput({
  studentId,
  trimesterNumber,
  field,
  initial,
  label,
}: Target & { initial: number; label: string }) {
  const [value, setValue] = useState(String(initial));
  const { status, message, save } = useAutoSave({
    studentId,
    trimesterNumber,
    field,
  });

  return (
    <div>
      <input
        inputMode="numeric"
        aria-label={label}
        aria-invalid={status === "error"}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          save(event.target.value);
        }}
        onFocus={(event) => event.target.select()}
        onBlur={() => save(value, true)}
        className={`form-control w-16 rounded-lg px-2 py-1.5 text-center text-sm tabular-nums ${statusBorder(status)}`}
      />
      {status === "error" ? (
        <p className="text-danger mt-1 text-xs font-semibold">{message}</p>
      ) : null}
    </div>
  );
}

export function ObservationsInput({
  studentId,
  trimesterNumber,
  initial,
  label,
}: Omit<Target, "field"> & { initial: string; label: string }) {
  const [value, setValue] = useState(initial);
  const { status, message, save } = useAutoSave(
    { studentId, trimesterNumber, field: "observaciones" },
    700,
  );

  return (
    <div>
      <textarea
        aria-label={label}
        rows={2}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          save(event.target.value);
        }}
        onBlur={() => save(value, true)}
        placeholder="Observación para la libreta…"
        className={`form-control w-full resize-y rounded-lg px-2.5 py-1.5 text-sm ${statusBorder(status)}`}
      />
      {status === "error" ? (
        <p className="text-danger mt-1 text-xs font-semibold">{message}</p>
      ) : null}
    </div>
  );
}

export function TrimesterDaysForm({
  courseId,
  trimesterNumber,
  initial,
}: {
  courseId: string;
  trimesterNumber: number;
  initial: number | null;
}) {
  const [value, setValue] = useState(initial === null ? "" : String(initial));
  const [status, setStatus] = useState<Status>("idle");
  const [, startTransition] = useTransition();

  return (
    <label className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold">Días laborables del trimestre</span>
      <input
        inputMode="numeric"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={() =>
          startTransition(async () => {
            const formData = new FormData();
            formData.set("totalDays", value);
            const result = await updateTrimesterDays(
              courseId,
              trimesterNumber,
              formData,
            );
            setStatus(result?.error ? "error" : "saved");
          })
        }
        placeholder="Ej. 69"
        className={`form-control w-20 rounded-lg px-2 py-1.5 text-center text-sm tabular-nums ${statusBorder(status)}`}
      />
      <span className="text-muted text-xs">
        Se usa para calcular los días asistidos.
      </span>
    </label>
  );
}
