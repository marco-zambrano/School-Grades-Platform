import Link from "next/link";
import { PASSING_GRADE, formatGrade, isInDifficulty } from "@/lib/grades";
import type { SubjectOverview } from "@/lib/overview";

const MAX = 10;
const rowClass =
  "grid grid-cols-[minmax(0,1fr)_3.2rem] items-center gap-x-5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_3.2rem]";
const plotClass = "relative order-last col-span-2 sm:order-none sm:col-span-1";

/** Una fila por materia y un punto por estudiante, con la línea en 7. */
export function DotPlot({
  subjects,
  hrefFor,
}: {
  subjects: SubjectOverview[];
  hrefFor: (code: string) => string;
}) {
  const lowest = Math.min(...subjects.flatMap((subject) => subject.averages));
  const min = Math.min(5, Math.floor(lowest));
  const position = (value: number) => `${((value - min) / (MAX - min)) * 100}%`;
  const ticks = Array.from({ length: MAX - min + 1 }, (_, index) => min + index);

  return (
    <div>
      <div aria-hidden="true" className={`${rowClass} text-sm tabular-nums text-soft`}>
        <span className="hidden sm:block" />
        <span className={`${plotClass} h-7`}>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute -translate-x-1/2"
              style={{ left: position(tick) }}
            >
              {tick}
            </span>
          ))}
        </span>
      </div>
      {subjects.map((subject) => (
        <Link
          key={subject.code}
          href={hrefFor(subject.code)}
          className={`${rowClass} row-link -mx-3 min-h-[3.2rem] px-3 py-2 sm:py-0`}
        >
          <span className="font-medium leading-tight">{subject.name}</span>
          <span
            role="img"
            aria-label={`${subject.lowCount} de ${subject.averages.length} estudiantes con promedio menor a ${PASSING_GRADE}`}
            className={`${plotClass} block h-9`}
          >
            <span className="absolute inset-x-0 top-1/2 h-px bg-line-strong" />
            <span
              className="absolute inset-y-0 -ml-px w-0.5 bg-ink"
              style={{ left: position(PASSING_GRADE) }}
            />
            {subject.averages.map((average, index) => (
              <span
                key={index}
                className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                  isInDifficulty(average) ? "bg-low" : "bg-(--dot)"
                }`}
                style={{ left: position(average) }}
              />
            ))}
          </span>
          <strong className="text-right text-lg font-semibold tabular-nums">
            {formatGrade(subject.average)}
          </strong>
        </Link>
      ))}
      <p className="mt-4 flex items-center gap-2.5 text-sm">
        <span aria-hidden="true" className="size-3.5 rounded-full bg-low" />
        Promedio menor a {PASSING_GRADE}
      </p>
    </div>
  );
}
