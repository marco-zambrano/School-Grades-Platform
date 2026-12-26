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
  return status === "saved" ? "!border-accent" : "";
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
      aria-invalid={status === "error"}
      className={`field min-w-[4.2rem] !px-2 text-center font-semibold ${statusBorder(status)}`}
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
      aria-invalid={status === "error"}
      className={`field min-w-[4.2rem] !px-2 text-center font-semibold ${statusBorder(status)}`}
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
        className={`field !w-20 text-center tabular-nums ${statusBorder(status)}`}
      />
      {status === "error" ? (
        <p className="mt-1 text-sm font-medium text-low">{message}</p>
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
        aria-invalid={status === "error"}
        className={`field min-w-72 resize-y ${statusBorder(status)}`}
      />
      {status === "error" ? (
        <p className="mt-1 text-sm font-medium text-low">{message}</p>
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
    <label className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="font-medium">Días laborables del trimestre</span>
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
        aria-invalid={status === "error"}
        className={`field !w-24 text-center tabular-nums ${statusBorder(status)}`}
      />
    </label>
  );
}
