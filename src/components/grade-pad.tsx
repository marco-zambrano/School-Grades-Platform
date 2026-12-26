import type { Ref } from "react";
import { formatGrade, parseGradeInput } from "@/lib/grades";

const KEYS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", ",", "0"];

const keyClass =
  "row-link min-h-[3.3rem] bg-page text-2xl font-medium tabular-nums shadow-[inset_0_0_0_1px_var(--line-strong)]";

/** Estudiante actual, su nota en grande y el teclado de números. */
export function GradePad({
  ref,
  name,
  raw,
  valid,
  suggestion,
  average,
  low,
  previous,
  others,
  fresh,
  canUndo,
  onWrite,
  onFix,
  onNext,
  onPrevious,
  onUndo,
}: {
  ref: Ref<HTMLDivElement>;
  name: string;
  raw: string;
  valid: boolean;
  suggestion: string | null;
  average: string;
  low: boolean;
  /** Promedio sin esta nota, cuando ya hay una escrita. */
  previous: string | null;
  others: { id: string; name: string; raw: string }[];
  fresh: boolean;
  canUndo: boolean;
  onWrite: (value: string) => void;
  onFix: (value: string) => void;
  onNext: () => void;
  onPrevious?: () => void;
  onUndo: () => void;
}) {
  return (
    <section
      ref={ref}
      aria-label="Estudiante actual"
      className="order-first flex w-full flex-none flex-col gap-4 rounded-xl sm:max-w-[26rem] sm:bg-wash sm:p-5 xl:sticky xl:top-6 xl:order-none xl:max-h-[calc(100dvh-3rem)] xl:w-[19rem] xl:overflow-y-auto slim-scroll"
    >
      <h2 aria-live="polite" className="text-2xl">
        {name}
      </h2>
      <div className="flex items-stretch gap-4">
        <div
          className={`flex min-h-[5.3rem] flex-1 items-center justify-center rounded-[10px] border-[3px] bg-page text-5xl font-semibold tracking-tight tabular-nums ${valid ? "border-accent" : "border-low"}`}
        >
          {raw || <span className="text-soft">—</span>}
        </div>
        <div className="flex flex-1 flex-col justify-center">
          <span className="text-sm text-soft">
            {previous === null ? "Promedio hasta ahora" : "Promedio con esta nota"}
          </span>
          <strong
            className={`text-[1.6rem] font-semibold leading-tight tabular-nums ${low ? "text-low" : ""}`}
          >
            {average}
          </strong>
          {previous !== null && previous !== "—" ? (
            <span className="text-sm tabular-nums text-soft">Antes {previous}</span>
          ) : null}
        </div>
      </div>

      {valid ? null : (
        <div className="flex flex-col gap-2">
          <p className="font-medium text-low">La nota va de 0 a 10.</p>
          {suggestion ? (
            <button type="button" onClick={() => onFix(suggestion)} className="btn btn-danger">
              Cambiar a {suggestion}
            </button>
          ) : null}
        </div>
      )}

      {/* Las teclas no quitan el foco de la casilla. */}
      <div
        onMouseDown={(event) => event.preventDefault()}
        className="grid grid-cols-3 gap-2"
      >
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            aria-label={key === "," ? "coma" : undefined}
            onClick={() => onWrite((fresh ? "" : raw) + key)}
            className={keyClass}
          >
            {key}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onWrite(raw.slice(0, -1))}
          className={`${keyClass} !text-base`}
        >
          Borrar
        </button>
      </div>

      <button type="button" onClick={onNext} className="btn btn-lg btn-primary">
        Siguiente estudiante
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onPrevious}
          disabled={!onPrevious}
          className="btn btn-secondary !px-2"
        >
          Anterior
        </button>
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="btn btn-secondary !px-2"
        >
          Deshacer
        </button>
      </div>

      <div className="border-t border-line-strong pt-4">
        <h3 className="mb-2">Sus otras notas</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {others.map((other) => {
            const parsed = parseGradeInput(other.raw);
            return (
              <li key={other.id} className="flex justify-between gap-3">
                <span className="text-soft">{other.name}</span>
                <span className="font-medium tabular-nums">
                  {formatGrade(parsed.ok ? parsed.value : null)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
