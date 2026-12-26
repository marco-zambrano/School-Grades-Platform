"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import {
  PASSING_GRADE,
  cleanGradeInput,
  formatGrade,
  gradeToRaw,
  isInDifficulty,
  letterFromScore,
  mean,
  missingAportes,
  parseGradeInput,
  parsePastedCells,
  suggestGrade,
  summarizeStudent,
} from "@/lib/grades";
import {
  ACTIVITY_TYPES,
  subjectMinAportes,
  trimesterInputs,
} from "@/lib/subjects";
import { AddActivityForm, DeleteActivity } from "./activity-forms";
import type { GradeBookProps } from "./grade-book";
import { GradeModes, SaveProblem } from "./grade-modes";
import { LetterToggle } from "./preferences";
import { BackLink, Button, Low, Page, PageHeader, buttonClass } from "./ui";
import {
  isValidGrade,
  useGradeEdits,
  type GradeActivity,
  type GradeCell,
} from "./use-grade-saver";

type Summary = ReturnType<typeof summarizeStudent>;
type CalcKey = "aportes70" | "eval30" | "subjectAverage" | "sumativaFinal";
type Column =
  | { title: string; activity: GradeActivity; calc?: undefined }
  | { title: string; activity?: undefined; calc: CalcKey };
type Group = { title: string; columns: Column[] };
type Edit = GradeCell & { raw: string };

/**
 * Columnas en el orden de la hoja TRIMESTRE_I, con sus promedios intercalados:
 * así un bloque copiado de Excel cae en las mismas columnas.
 */
function columnGroups(activities: GradeActivity[], isMedia: boolean): Group[] {
  const ofType = (...types: string[]): Column[] =>
    activities
      .filter((activity) => types.includes(activity.type))
      .map((activity) => ({ title: activity.name, activity }));
  const calc = (key: CalcKey, title: string): Column => ({ calc: key, title });
  const { INDIVIDUAL, GRUPAL, PROYECTO, SUMATIVA } = ACTIVITY_TYPES;

  const groups: Group[] = [
    { title: "Individuales", columns: ofType(INDIVIDUAL) },
    { title: "Grupales", columns: ofType(GRUPAL) },
    { title: "", columns: isMedia ? [calc("aportes70", "Aportes 70 %")] : [] },
    { title: "Evaluación", columns: ofType(PROYECTO, SUMATIVA) },
    {
      title: "",
      columns: [
        ...(isMedia ? [calc("eval30", "Evaluación 30 %")] : []),
        calc("subjectAverage", "Promedio"),
      ],
    },
  ];
  if (isMedia) {
    groups.push({
      title: "Refuerzo, si hace falta",
      columns: [
        ...ofType(
          ACTIVITY_TYPES.REFUERZO_DIRECTA,
          ACTIVITY_TYPES.REFUERZO_CALIFICACION,
          ACTIVITY_TYPES.REFUERZO_SUPLETORIA,
        ),
        calc("sumativaFinal", "Sumativa final"),
      ],
    });
  }
  return groups.filter((group) => group.columns.length > 0);
}

const valueOf = (raw: string) => {
  const parsed = parseGradeInput(raw);
  return parsed.ok ? parsed.value : null;
};

const averageOf = (values: (number | null)[]) =>
  mean(values.filter((value): value is number => value !== null));

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Todas las notas de la materia en una hoja que se llena como la de Excel. */
export function GradeSheet(props: GradeBookProps) {
  const { students, activities, subnivel } = props;
  const { rawOf, store, saveText, retry, failedCount } = useGradeEdits();
  /** Cada paso deshace una nota escrita o un bloque pegado. */
  const [history, setHistory] = useState<Edit[][]>([]);
  /** Al llegar a una celda, la primera tecla reemplaza la nota. */
  const [fresh, setFresh] = useState(true);
  const [notice, setNotice] = useState("");
  const sheet = useRef<HTMLDivElement>(null);

  const isMedia = subnivel === "BASICA_MEDIA";
  const groups = columnGroups(activities, isMedia);
  const columns = groups.flatMap((group) => group.columns);
  const required = trimesterInputs(activities);
  const isRequired = (activity: GradeActivity) => required.includes(activity);
  const groupStarts = new Set(groups.map((group) => group.columns[0]));

  const [active, setActive] = useState(() => {
    const gapRow = (activity: GradeActivity) =>
      students.findIndex((student) => rawOf(activity, student.id) === "");
    const activity =
      activities.find((item) => item.id === props.startActivityId) ??
      required.find((item) => gapRow(item) > 0) ??
      required.find((item) => gapRow(item) === 0) ??
      activities[0];
    return { row: Math.max(gapRow(activity), 0), activityId: activity.id };
  });
  const activeActivity =
    activities.find((activity) => activity.id === active.activityId) ?? activities[0];
  const activeRow = Math.min(active.row, students.length - 1);
  const activeColumn = columns.findIndex((column) => column.activity === activeActivity);

  function focusCell(row: number, column: number) {
    const input = sheet.current?.querySelector<HTMLInputElement>(
      `[data-cell="${row}-${column}"]`,
    );
    input?.focus();
    input?.select();
    return Boolean(input);
  }

  // Al abrir la página ya se puede escribir la primera nota que falta.
  const start = useRef([activeRow, activeColumn] as const);
  useEffect(() => {
    // En el celular se abriría el teclado encima de la lista.
    if (!window.matchMedia("(pointer: coarse)").matches) focusCell(...start.current);
  }, []);

  const rows = students.map((student) => {
    const values = new Map(
      activities.map((activity) => [activity, valueOf(rawOf(activity, student.id))]),
    );
    const summary: Summary = summarizeStudent(
      activities.map((activity) => ({ type: activity.type, value: values.get(activity)! })),
      subnivel,
    );
    const sumativa = activities.find((a) => a.type === ACTIVITY_TYPES.SUMATIVA);
    return { student, values, summary, sumativa: sumativa ? values.get(sumativa)! : null };
  });

  /** El refuerzo que corresponde depende de si la sumativa llega a 7. */
  function applies(activity: GradeActivity, sumativa: number | null) {
    if (isRequired(activity)) return true;
    if (sumativa === null) return false;
    return (activity.type === ACTIVITY_TYPES.REFUERZO_DIRECTA) === sumativa >= PASSING_GRADE;
  }

  const wrongCells = students.flatMap((student, row) =>
    columns.flatMap((column, index) => {
      if (!column.activity) return [];
      const raw = rawOf(column.activity, student.id);
      return isValidGrade(raw) ? [] : [{ row, column: index, activity: column.activity, raw }];
    }),
  );
  const wrong =
    wrongCells.find((cell) => cell.row === activeRow && cell.column === activeColumn) ??
    wrongCells[0];
  const suggestion = wrong ? suggestGrade(wrong.raw) : null;

  const missing = required.reduce(
    (sum, activity) =>
      sum + students.filter((student) => rawOf(activity, student.id) === "").length,
    0,
  );
  const missingActivities = missingAportes(activities, props.subjectCode);

  function write(activity: GradeActivity, studentId: string, value: string) {
    const cell = { activityId: activity.id, studentId };
    const raw = rawOf(activity, studentId);
    if (fresh) setHistory([...history, [{ ...cell, raw }]]);
    setFresh(false);
    setNotice("");
    store(cell, cleanGradeInput(value), fresh ? raw : history.at(-1)?.[0].raw);
  }

  function fixComma() {
    if (!wrong || !suggestion) return;
    const cell = { activityId: wrong.activity.id, studentId: students[wrong.row].id };
    setHistory([...history, [{ ...cell, raw: wrong.raw }]]);
    store(cell, suggestion);
    setFresh(true);
    focusCell(wrong.row, wrong.column);
  }

  function undo() {
    const last = history.at(-1);
    if (!last) return;
    setHistory(history.slice(0, -1));
    for (const { raw, ...cell } of last) store(cell, raw);
    setFresh(true);
    setNotice("");
    focusCell(
      students.findIndex((student) => student.id === last[0].studentId),
      columns.findIndex((column) => column.activity?.id === last[0].activityId),
    );
  }

  function paste(text: string, row: number, column: number) {
    const undoStep: Edit[] = [];
    let skipped = 0;
    parsePastedCells(text).forEach((cells, rowOffset) => {
      cells.forEach((text, columnOffset) => {
        // Un vacío no borra lo que ya estaba.
        if (text === "") return;
        const target = columns[column + columnOffset];
        // Los promedios de Excel no se pegan: aquí se calculan solos.
        if (target?.calc) return;
        const student = students[row + rowOffset];
        const parsed = parseGradeInput(text);
        if (!target || !student || !parsed.ok) {
          skipped += 1;
          return;
        }
        const cell = { activityId: target.activity.id, studentId: student.id };
        undoStep.push({ ...cell, raw: rawOf(target.activity, student.id) });
        store(cell, gradeToRaw(parsed.value));
      });
    });
    if (undoStep.length > 0) setHistory([...history, undoStep]);
    setFresh(true);
    setNotice(
      [
        undoStep.length === 0
          ? "No se pegó ninguna nota."
          : `Se ${undoStep.length === 1 ? "pegó" : "pegaron"} ${plural(undoStep.length, "nota", "notas")}.`,
        skipped > 0
          ? `${plural(skipped, "celda no se usó", "celdas no se usaron")}: no caben en la lista o no son notas de 0 a 10.`
          : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  /** Salta los promedios y las celdas de refuerzo que no corresponden. */
  function move(rowStep: number, columnStep: number) {
    let row = activeRow + rowStep;
    let column = activeColumn + columnStep;
    while (row >= 0 && row < students.length && column >= 0 && column < columns.length) {
      if (focusCell(row, column)) return;
      row += rowStep;
      column += columnStep;
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const steps: Record<string, [number, number] | false> = {
      Enter: [event.shiftKey ? -1 : 1, 0],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0],
      // Dentro de una nota a medio corregir, las flechas mueven el cursor.
      ArrowLeft: input.selectionStart === 0 && [0, -1],
      ArrowRight: input.selectionEnd === input.value.length && [0, 1],
    };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      move(...step);
    } else if (event.key === "Escape" && !fresh) {
      undo();
    } else if (event.key.toLowerCase() === "z" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      undo();
    }
  }

  const calcText = (summary: Summary, key: CalcKey) => {
    const value = summary[key];
    if (key !== "subjectAverage") return formatGrade(value);
    return (
      <>
        {isInDifficulty(value) ? <Low>{formatGrade(value)}</Low> : formatGrade(value)}
        {isMedia || value === null ? null : (
          <span className="ml-2 font-normal text-soft">{letterFromScore(value)}</span>
        )}
      </>
    );
  };

  return (
    <Page className="!gap-4 lg:!pb-6 lg:!pt-5">
      <div className="-mb-4 -ml-2">
        <BackLink href={props.courseHref}>Todas las materias</BackLink>
      </div>
      <PageHeader
        title={props.subjectTitle}
        subtitle={`${props.place}. ${
          missing === 0
            ? "Están todas las notas."
            : `${missing === 1 ? "Falta" : "Faltan"} ${plural(missing, "nota", "notas")}.`
        }`}
        actions={
          <>
            <span className="max-sm:hidden">
              <LetterToggle className={buttonClass("secondary")} />
            </span>
            <GradeModes current="lista" gradesHref={props.gradesHref} />
          </>
        }
      />
      <SaveProblem count={failedCount} onRetry={retry} />

      <div className="flex min-h-[3.4rem] flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-wash py-1.5 pl-4 pr-1.5">
        {wrong ? (
          <p className="min-w-0 flex-1 font-medium text-low sm:flex-none">
            {students[wrong.row].fullName}, {wrong.activity.name}: {wrong.raw} no va de 0 a 10.
          </p>
        ) : (
          <p className="min-w-0 flex-1 sm:flex-none">
            <strong className="font-semibold">{students[activeRow].fullName}</strong>
            <span className="text-soft">, {activeActivity.name}</span>
          </p>
        )}
        {suggestion ? (
          <Button variant="danger" onClick={fixComma}>
            Cambiar a {suggestion}
          </Button>
        ) : null}
        <p role="status" className="text-soft max-sm:order-last max-sm:basis-full sm:ml-auto">
          {notice || saveText(wrongCells.length)}
        </p>
        <Button variant="secondary" disabled={history.length === 0} onClick={undo}>
          Deshacer
        </Button>
      </div>

      <div ref={sheet} className="slim-scroll grade-sheet">
        <table>
          <thead>
            <tr>
              <th scope="col" rowSpan={2} className="name">
                Estudiante
              </th>
              {groups.map((group) =>
                group.title ? (
                  <th
                    key={group.title}
                    scope="colgroup"
                    colSpan={group.columns.length}
                    className="group-start"
                  >
                    {group.title}
                  </th>
                ) : (
                  <Fragment key={group.columns.map((column) => column.calc).join()}>
                    {group.columns.map((column) => (
                      <th
                        key={column.calc}
                        scope="col"
                        rowSpan={2}
                        className={`${groupStarts.has(column) ? "group-start" : ""} ${column.calc === "subjectAverage" ? "!text-ink" : ""}`}
                      >
                        {column.title}
                      </th>
                    ))}
                  </Fragment>
                ),
              )}
            </tr>
            <tr>
              {groups
                .filter((group) => group.title)
                .flatMap((group) => group.columns)
                .map((column) => (
                  <th
                    key={column.activity?.id ?? column.calc}
                    scope="col"
                    className={`${groupStarts.has(column) ? "group-start" : ""} ${column.activity === activeActivity ? "on" : ""}`}
                  >
                    {column.title}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ student, summary, sumativa }, row) => (
              <tr key={student.id}>
                <th scope="row" className={`name ${row === activeRow ? "on" : ""}`}>
                  <span className="flex items-baseline gap-2.5">
                    <span className="w-5 flex-none text-right font-normal tabular-nums text-soft">
                      {row + 1}
                    </span>
                    {student.fullName}
                  </span>
                </th>
                {columns.map((column, index) => {
                  const start = groupStarts.has(column) ? "group-start" : "";
                  if (column.calc) {
                    return (
                      <td
                        key={column.calc}
                        className={`calc ${start} ${column.calc === "subjectAverage" ? "text-lg font-semibold !text-ink" : ""}`}
                      >
                        {calcText(summary, column.calc)}
                      </td>
                    );
                  }
                  const { activity } = column;
                  const raw = rawOf(activity, student.id);
                  const counts = applies(activity, sumativa);
                  if (!counts && raw === "") {
                    return (
                      <td key={activity.id} className={`calc ${start}`}>
                        <span className="sr-only">No corresponde</span>
                      </td>
                    );
                  }
                  return (
                    <td key={activity.id} className={start}>
                      <input
                        data-cell={`${row}-${index}`}
                        aria-label={`${activity.name} de ${student.fullName}`}
                        aria-invalid={!isValidGrade(raw)}
                        inputMode="decimal"
                        autoComplete="off"
                        value={raw}
                        className={counts ? "" : "text-soft line-through"}
                        onChange={(event) => write(activity, student.id, event.target.value)}
                        onFocus={(event) => {
                          event.target.select();
                          setActive({ row, activityId: activity.id });
                          setFresh(true);
                        }}
                        onKeyDown={onKeyDown}
                        onPaste={(event) => {
                          event.preventDefault();
                          paste(event.clipboardData.getData("text"), row, index);
                        }}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="name">
                Promedio del curso
              </th>
              {columns.map((column) => (
                <td
                  key={column.activity?.id ?? column.calc}
                  className={`calc ${groupStarts.has(column) ? "group-start" : ""}`}
                >
                  {formatGrade(
                    averageOf(
                      rows.map(({ values, summary }) =>
                        column.activity
                          ? values.get(column.activity)!
                          : summary[column.calc],
                      ),
                    ),
                  )}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-4">
        <div className="max-w-2xl text-sm text-soft">
          <p>
            Enter baja al siguiente estudiante y las flechas mueven de celda. También puede copiar
            las notas en Excel y pegarlas aquí.
          </p>
          {isMedia ? <p>El refuerzo solo cuenta cuando sube la nota.</p> : null}
          {missingActivities > 0 ? (
            <p>
              Esta materia pide {subjectMinAportes(props.subjectCode)} actividades individuales o
              grupales: {missingActivities === 1 ? "falta 1" : `faltan ${missingActivities}`}.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
          {activeActivity.locked ? null : (
            <DeleteActivity
              key={activeActivity.id}
              activityId={activeActivity.id}
              name={activeActivity.name}
              onDeleted={() => setHistory([])}
            />
          )}
          <AddActivityForm
            gradebookId={props.gradebookId}
            onAdded={(id) => setActive({ row: 0, activityId: id })}
          />
        </div>
      </div>
    </Page>
  );
}
