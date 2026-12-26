"use client";

import Link from "next/link";
import { GRADE_MODE_COOKIE, type GradeMode } from "@/lib/grade-mode";

/** La próxima vez se abre en el mismo modo. */
function remember(mode: GradeMode) {
  document.cookie = `${GRADE_MODE_COOKIE}=${mode}; path=/; max-age=31536000; samesite=lax`;
}

/** Dos formas de poner las mismas notas. */
export function GradeModes({
  current,
  gradesHref,
}: {
  current: GradeMode;
  gradesHref: string;
}) {
  const modes = [
    { mode: "una", label: "Una por una", href: gradesHref },
    { mode: "lista", label: "Lista como Excel", href: `${gradesHref}/cuadro` },
  ] as const;

  return (
    <nav aria-label="Forma de poner notas" className="seg">
      {modes.map(({ mode, label, href }) => (
        <Link
          key={mode}
          href={href}
          prefetch={false}
          onClick={() => remember(mode)}
          aria-current={mode === current ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function SaveProblem({ count, onRetry }: { count: number; onRetry: () => void }) {
  if (count === 0) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-4 rounded-xl bg-wash p-4">
      <p className="font-medium text-low">
        {count === 1
          ? "No se pudo guardar una nota. Revise la conexión."
          : `No se pudieron guardar ${count} notas. Revise la conexión.`}
      </p>
      <button type="button" onClick={onRetry} className="btn btn-danger">
        Volver a intentar
      </button>
    </div>
  );
}
