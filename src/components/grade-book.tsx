"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  cleanGradeInput,
  computeSubjectAverage,
  formatGrade,
  isInDifficulty,
  letterFromScore,
  missingAportes,
  parseGradeInput,
  suggestGrade,
} from "@/lib/grades";
import {
  ACTIVITY_TYPES,
  REFUERZO_TYPES,
  subjectMinAportes,
  type Subnivel,
} from "@/lib/subjects";
import { AddActivityForm, DeleteActivity } from "./activity-forms";
import { GradePad } from "./grade-pad";
import { SideFooter, sideClass } from "./side-nav";
import { BackLink, ButtonLink, Mark, Page, Progress } from "./ui";
import { cellKey, useGradeSaver, type GradeCell } from "./use-grade-saver";

type Activity = {
  id: string;
  name: string;
  type: string;
  locked: boolean;
  /** Notas guardadas por estudiante, ya con coma. */
  grades: Record<string, string>;
};
type Student = { id: string; fullName: string };

export type GradeBookProps = {
  courseHref: string;
  sheetHref: string;
  gradebookId: string;
  subjectCode: string;
  subjectTitle: string;
  place: string;
  subnivel: Subnivel;
  teacherName: string;
  students: Student[];
  activities: Activity[];
  startActivityId?: string;
  startStudentId?: string;
};

const GROUPS: { title: string; types: string[] }[] = [
  { title: "Individuales", types: [ACTIVITY_TYPES.INDIVIDUAL] },
  { title: "Grupales", types: [ACTIVITY_TYPES.GRUPAL] },
  { title: "Evaluación", types: [ACTIVITY_TYPES.PROYECTO, ACTIVITY_TYPES.SUMATIVA] },
  { title: "Refuerzo, si hace falta", types: REFUERZO_TYPES },
];

const isRefuerzo = (activity: Activity) =>
  (REFUERZO_TYPES as string[]).includes(activity.type);

const isValid = (raw: string) => parseGradeInput(raw).ok;
const isPlaced = (raw: string) => raw !== "" && isValid(raw);

/** En pantallas anchas el teclado está al lado de la lista; en las demás, arriba. */
const isWide = () => window.matchMedia("(min-width: 1280px)").matches;

export function GradeBook(props: GradeBookProps) {
  const { students, activities, subnivel } = props;
  /** Lo escrito en esta visita, encima de lo que ya estaba guardado. */
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<(GradeCell & { raw: string })[]>([]);
  /** Al llegar a una casilla, la primera tecla reemplaza la nota. */
  const [fresh, setFresh] = useState(true);
  const saver = useGradeSaver();
  const list = useRef<HTMLOListElement>(null);
  const pad = useRef<HTMLDivElement>(null);

  function focusRow(index: number) {
    if (!isWide()) return;
    const input = list.current?.querySelectorAll("input")[index];
    input?.focus();
    input?.select();
  }

  const rawOf = (activity: Activity, studentId: string) =>
    edits[cellKey({ activityId: activity.id, studentId })] ?? activity.grades[studentId] ?? "";
  const placedIn = (activity: Activity) =>
    students.filter((student) => isPlaced(rawOf(activity, student.id))).length;
  const firstGap = (activity: Activity) => {
    const gap = students.findIndex((student) => rawOf(activity, student.id) === "");
    return students[Math.max(gap, 0)].id;
  };

  const [activityId, setActivityId] = useState(() => {
    const required = activities.filter((activity) => !isRefuerzo(activity));
    const started = required.find((a) => placedIn(a) > 0 && placedIn(a) < students.length);
    const open = required.find((a) => placedIn(a) < students.length);
    return props.startActivityId ?? (started ?? open ?? activities[0]).id;
  });
  const active = activities.find((activity) => activity.id === activityId) ?? activities[0];
  const [studentId, setStudentId] = useState(() => props.startStudentId ?? firstGap(active));
  const row = Math.max(0, students.findIndex((student) => student.id === studentId));
  const student = students[row];
  const raw = rawOf(active, student.id);

  // Al abrir la página ya se puede escribir la primera nota que falta.
  const startRow = useRef(row);
  useEffect(() => focusRow(startRow.current), []);

  function averageOf(id: string, skip?: Activity) {
    return computeSubjectAverage(
      activities.map((activity) => {
        const parsed = parseGradeInput(activity === skip ? "" : rawOf(activity, id));
        return { type: activity.type, value: parsed.ok ? parsed.value : null };
      }),
      subnivel,
    );
  }

  function store(cell: GradeCell, next: string, previous = "") {
    setEdits((current) => ({ ...current, [cellKey(cell)]: next }));
    // Al pasar de "8" a "85" pudo guardarse el 8: vuelve a quedar la nota anterior.
    saver.queue(cell, isValid(next) ? next : isValid(previous) ? previous : "");
  }

  function write(value: string) {
    const cell = { activityId: active.id, studentId: student.id };
    const previous = fresh ? raw : history.at(-1)?.raw;
    if (fresh) setHistory([...history, { ...cell, raw }]);
    setFresh(false);
    store(cell, cleanGradeInput(value), previous);
  }

  function goTo(index: number) {
    setStudentId(students[index].id);
    setFresh(true);
    focusRow(index);
  }

  function next() {
    if (!isValid(raw)) return;
    if (row < students.length - 1) return goTo(row + 1);
    const gap = students.findIndex((item) => rawOf(active, item.id) === "");
    if (gap >= 0) goTo(gap);
  }

  function pickActivity(activity: Activity) {
    const target = firstGap(activity);
    setActivityId(activity.id);
    setStudentId(target);
    setFresh(true);
    focusRow(students.findIndex((item) => item.id === target));
  }

  function undo() {
    const last = history.at(-1);
    if (!last) return;
    setHistory(history.slice(0, -1));
    setActivityId(last.activityId);
    setStudentId(last.studentId);
    setFresh(true);
    store(last, last.raw);
    focusRow(students.findIndex((item) => item.id === last.studentId));
  }

  const now = averageOf(student.id);
  const placed = placedIn(active);
  const wrong = students.filter((item) => !isValid(rawOf(active, item.id))).length;
  const missing = missingAportes(activities, props.subjectCode);
  const averageText = (value: number | null) =>
    subnivel === "BASICA_ELEMENTAL" && value !== null
      ? `${formatGrade(value)} (${letterFromScore(value)})`
      : formatGrade(value);

  let saveText = "Se guardan solas mientras escribe.";
  if (saver.busy) saveText = "Guardando…";
  else if (wrong > 0) saveText = `Falta corregir ${wrong}.`;
  else if (Object.keys(edits).length > 0) saveText = "Todo quedó guardado.";

  const refuerzoHint =
    active.type === ACTIVITY_TYPES.REFUERZO_DIRECTA
      ? "Para quienes sacaron 7 o más en la sumativa."
      : "Para quienes sacaron menos de 7 en la sumativa.";

  function status(activity: Activity) {
    if (isRefuerzo(activity)) return "";
    const count = placedIn(activity);
    if (count === students.length) return "Lista";
    return count === 0 ? "Sin notas" : `Faltan ${students.length - count}`;
  }

  const groups = GROUPS.map((group) => ({
    title: group.title,
    items: activities.filter((activity) => group.types.includes(activity.type)),
  })).filter((group) => group.items.length > 0);

  return (
    <>
      <Page>
        <header className="flex flex-col gap-4">
          <div className="-mb-1 -ml-2 lg:hidden">
            <BackLink href={props.courseHref}>
              {`${props.subjectTitle}, ${props.place}`}
            </BackLink>
          </div>
          <label className="lg:hidden">
            <span className="mb-1.5 block font-medium">Actividad</span>
            <select
              className="field font-semibold"
              value={active.id}
              onChange={(event) => {
                const picked = activities.find((a) => a.id === event.target.value);
                if (picked) pickActivity(picked);
              }}
            >
              {groups.map((group) => (
                <optgroup key={group.title} label={group.title}>
                  {group.items.map((activity) => (
                    <option key={activity.id} value={activity.id}>
                      {[activity.name, status(activity)].filter(Boolean).join(": ")}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="hidden text-3xl tracking-tight sm:text-[2.45rem] lg:block">
                {active.name}
              </h1>
              <p className="tabular-nums text-soft lg:mt-2 lg:text-lg">
                {isRefuerzo(active)
                  ? `${refuerzoHint} ${placed} ${placed === 1 ? "nota puesta" : "notas puestas"}. `
                  : `${placed} de ${students.length} notas. `}
                <span role="status">{saveText}</span>
              </p>
            </div>
            <ButtonLink href={props.sheetHref}>Ver el cuadro completo</ButtonLink>
          </div>
          {isRefuerzo(active) ? null : <Progress value={placed / students.length} />}
          {saver.failedCount > 0 ? (
            <div role="alert" className="flex flex-wrap items-center gap-4 rounded-xl bg-wash p-4">
              <p className="font-medium text-low">
                {saver.failedCount === 1
                  ? "No se pudo guardar una nota. Revise la conexión."
                  : `No se pudieron guardar ${saver.failedCount} notas. Revise la conexión.`}
              </p>
              <button type="button" onClick={saver.retry} className="btn btn-danger">
                Volver a intentar
              </button>
            </div>
          ) : null}
        </header>

        <div className="flex flex-col gap-10 xl:flex-row xl:items-start">
          <section aria-label="Notas de los estudiantes" className="min-w-0 flex-1">
            <div className="flex items-end gap-4 border-b border-edge px-3 pb-2 text-sm font-medium text-soft">
              <span className="flex-1">Estudiante</span>
              <span className="w-20 text-right">Promedio</span>
              <span className="w-[5.8rem] text-center">Nota</span>
            </div>
            <ol ref={list}>
              {students.map((item, index) => {
                const value = rawOf(active, item.id);
                const bad = !isValid(value);
                const on = index === row;
                const average = averageOf(item.id);
                return (
                  <li key={item.id} className={`border-b ${on ? "bg-fill" : ""}`}>
                    <label className="flex min-h-[3.55rem] cursor-pointer items-center gap-4 px-3 py-1">
                      <span className="w-6 flex-none tabular-nums text-soft">{index + 1}</span>
                      <span
                        className={`min-w-0 flex-1 text-[1.06rem] leading-tight ${on ? "font-semibold" : "font-medium"}`}
                      >
                        {item.fullName}
                        {bad ? (
                          <span className="block text-sm font-medium text-low">
                            La nota va de 0 a 10. No se guardó.
                          </span>
                        ) : null}
                      </span>
                      <span
                        className={`flex-none text-right tabular-nums ${isInDifficulty(average) ? "font-medium text-low" : "text-soft"}`}
                      >
                        {averageText(average)}
                      </span>
                      <input
                        inputMode="none"
                        autoComplete="off"
                        value={value}
                        aria-invalid={bad}
                        onChange={(event) => write(event.target.value)}
                        onFocus={(event) => {
                          event.target.select();
                          if (item.id !== student.id) {
                            setStudentId(item.id);
                            setFresh(true);
                          }
                          if (!isWide()) pad.current?.scrollIntoView({ block: "center" });
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === "ArrowDown") {
                            event.preventDefault();
                            next();
                          } else if (event.key === "ArrowUp") {
                            event.preventDefault();
                            if (row > 0) goTo(row - 1);
                          }
                        }}
                        className={`field h-[2.9rem] !min-h-0 !w-[5.8rem] flex-none !px-0 text-center text-xl font-semibold tabular-nums ${on && !bad ? "!border-accent shadow-[inset_0_0_0_1px_var(--accent)]" : ""}`}
                      />
                    </label>
                  </li>
                );
              })}
            </ol>
            {active.locked ? null : (
              <DeleteActivity
                key={active.id}
                activityId={active.id}
                name={active.name}
                onDeleted={() => setHistory([])}
              />
            )}
          </section>

          <GradePad
            ref={pad}
            name={student.fullName}
            raw={raw}
            valid={isValid(raw)}
            suggestion={suggestGrade(raw)}
            average={averageText(now)}
            low={isInDifficulty(now)}
            previous={isPlaced(raw) ? averageText(averageOf(student.id, active)) : null}
            others={activities
              .filter((activity) => activity !== active && !isRefuerzo(activity))
              .map((activity) => ({
                id: activity.id,
                name: activity.name,
                raw: rawOf(activity, student.id),
              }))}
            fresh={fresh}
            canUndo={history.length > 0}
            onWrite={write}
            onFix={(value) => {
              write(value);
              focusRow(row);
            }}
            onNext={next}
            onPrevious={row > 0 ? () => goTo(row - 1) : undefined}
            onUndo={undo}
          />
        </div>
      </Page>

      <div className={`${sideClass} lg:order-first`}>
        <Link href="/" className="mb-6 hidden min-h-[2.67rem] items-center px-3.5 lg:flex">
          <Mark />
        </Link>
        <div className="hidden lg:flex">
          <BackLink href={props.courseHref}>Todas las materias</BackLink>
        </div>
        <h2 className="px-3.5 pt-3 text-2xl">{props.subjectTitle}</h2>
        <p className="mb-5 px-3.5 text-soft">{props.place}</p>
        <nav aria-label="Actividades" className="flex flex-col gap-4">
          {groups.map((group) => (
            <div key={group.title} className="flex flex-col gap-0.5">
              <p className="mb-1 px-3.5 text-sm text-soft">{group.title}</p>
              {group.items.map((activity) => {
                const on = activity.id === active.id;
                const text = status(activity);
                return (
                  <button
                    key={activity.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pickActivity(activity)}
                    className={`row-link flex min-h-[2.67rem] w-full items-center justify-between gap-2.5 px-3.5 py-1.5 text-left leading-tight ${on ? "bg-fill-strong font-semibold" : ""}`}
                  >
                    <span className="min-w-0">{activity.name}</span>
                    <span
                      className={`flex-none text-sm tabular-nums ${text === "Lista" ? "font-normal text-soft" : "font-semibold"}`}
                    >
                      {text}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="mt-5 flex flex-col gap-2.5">
          <AddActivityForm
            gradebookId={props.gradebookId}
            onAdded={(id) => {
              setActivityId(id);
              setStudentId(students[0].id);
              setFresh(true);
            }}
          />
          {missing > 0 ? (
            <p className="px-3.5 text-sm text-soft">
              {missing === 1 ? "Falta 1 actividad" : `Faltan ${missing} actividades`} individuales
              o grupales. Esta materia pide {subjectMinAportes(props.subjectCode)}.
            </p>
          ) : null}
        </div>
        <SideFooter teacherName={props.teacherName} />
      </div>
    </>
  );
}
