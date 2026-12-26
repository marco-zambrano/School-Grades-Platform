"use client";

import { useActionState, useState } from "react";
import {
  createCourse,
  createSchoolYear,
  updateCourseSettings,
  updateSchoolYear,
  type ActionState,
} from "@/app/actions";
import { DEFAULT_INSTITUTION, JORNADAS } from "@/lib/institution";
import {
  DEFAULT_APORTE_ACTIVITIES,
  GRADES_BY_SUBNIVEL,
  SUBJECTS,
  SUBNIVELES,
  SUBNIVEL_HINTS,
  SUBNIVEL_LABELS,
  courseShortTitle,
  gradeName,
  subnivelForGrade,
  type Subnivel,
} from "@/lib/subjects";
import { Button, Field, FormError, FormSaved, Panel, SelectField } from "./ui";

const ALL_GRADES = SUBNIVELES.flatMap((subnivel) => GRADES_BY_SUBNIVEL[subnivel]);
const PARALLELS = ["A", "B", "C", "D", "E", "F"];
const OTHER = "otro";

type SchoolYearValues = {
  id?: string;
  label: string;
  institutionName: string;
  amieCode: string;
  district: string;
  principalName: string;
  jornada: string;
};

function InstitutionFields({ values }: { values?: SchoolYearValues }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field
          label="Institución"
          name="institutionName"
          placeholder={DEFAULT_INSTITUTION.institutionName}
          defaultValue={values?.institutionName ?? DEFAULT_INSTITUTION.institutionName}
        />
      </div>
      <Field
        label="Código AMIE"
        name="amieCode"
        placeholder={DEFAULT_INSTITUTION.amieCode}
        defaultValue={values?.amieCode ?? DEFAULT_INSTITUTION.amieCode}
      />
      <SelectField
        label="Jornada"
        name="jornada"
        defaultValue={values?.jornada ?? DEFAULT_INSTITUTION.jornada}
      >
        {JORNADAS.map((jornada) => (
          <option key={jornada} value={jornada}>
            {gradeName(jornada)}
          </option>
        ))}
      </SelectField>
      <div className="sm:col-span-2">
        <Field
          label="Distrito y circuito"
          name="district"
          placeholder={DEFAULT_INSTITUTION.district}
          defaultValue={values?.district ?? DEFAULT_INSTITUTION.district}
        />
      </div>
      <div className="sm:col-span-2">
        <Field
          label="Máxima autoridad"
          name="principalName"
          placeholder="Nombre que firma la libreta"
          defaultValue={values?.principalName ?? ""}
          hint="Aparece al pie de la libreta y del informe anual."
        />
      </div>
    </div>
  );
}

export function SchoolYearForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => (await createSchoolYear(formData)) ?? {},
    {},
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Field
        label="Año lectivo"
        name="label"
        required
        placeholder="2026-2027"
        hint="Como debe aparecer impreso en la libreta."
      />
      <InstitutionFields />
      <FormError>{state.error}</FormError>
      <Button type="submit" disabled={pending} className="self-start">
        Crear año lectivo
      </Button>
    </form>
  );
}

export function SchoolYearSettingsForm({ year }: { year: SchoolYearValues }) {
  const [state, formAction] = useActionState<
    ActionState & { ok?: boolean },
    FormData
  >(
    async (_previous, formData) =>
      (await updateSchoolYear(year.id ?? "", formData)) ?? {},
    {},
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Field label="Año lectivo" name="label" required defaultValue={year.label} />
      <InstitutionFields values={year} />
      <FormError>{state.error}</FormError>
      <FormSaved>{state.ok ? "Cambios guardados." : null}</FormSaved>
      <Button type="submit" className="self-start">
        Guardar año lectivo
      </Button>
    </form>
  );
}

/** Una elección entre pocas opciones, siempre a la vista. */
function Choice({
  legend,
  name,
  value,
  options,
  onChange,
  children,
}: {
  legend: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  children?: React.ReactNode;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-xl font-semibold tracking-tight">{legend}</legend>
      <div className="seg">
        {options.map((option) => (
          <label key={option.value} className="sm:!px-3">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      {children ? <div className="mt-4 max-w-xs">{children}</div> : null}
    </fieldset>
  );
}

export function CourseForm({
  years,
  suggestedYear,
}: {
  years: { id: string; label: string }[];
  suggestedYear: string;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => (await createCourse(formData)) ?? {},
    {},
  );
  const [yearId, setYearId] = useState(years[0]?.id ?? OTHER);
  const [newYear, setNewYear] = useState(years.length === 0 ? suggestedYear : "");
  const [grade, setGrade] = useState("QUINTO");
  const [parallel, setParallel] = useState("A");
  const [otherParallel, setOtherParallel] = useState("");

  const isNewYear = yearId === OTHER;
  const yearLabel = isNewYear ? newYear : years.find((year) => year.id === yearId)?.label;
  const finalParallel = parallel === OTHER ? otherParallel.trim().toUpperCase() : parallel;
  const title = courseShortTitle(grade, finalParallel).trim();
  const subnivel = subnivelForGrade(grade) ?? "BASICA_MEDIA";

  return (
    <form
      action={(formData) => {
        formData.set("schoolYearId", isNewYear ? "" : yearId);
        formData.set("newYear", isNewYear ? newYear : "");
        formData.set("parallel", finalParallel);
        formAction(formData);
      }}
      className="flex flex-col gap-10 xl:flex-row xl:items-start xl:gap-14"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-9">
        <Choice
          legend="Año lectivo"
          name="year"
          value={yearId}
          onChange={setYearId}
          options={[
            ...years.map((year) => ({ value: year.id, label: year.label })),
            { value: OTHER, label: years.length === 0 ? "Año nuevo" : "Otro año" },
          ]}
        >
          {isNewYear ? (
            <Field
              label="Escriba el año lectivo"
              required
              placeholder={suggestedYear}
              value={newYear}
              onChange={(event) => setNewYear(event.target.value)}
              hint="Los datos de la escuela se cambian en Ajustes del curso."
            />
          ) : null}
        </Choice>
        <Choice
          legend="Grado"
          name="gradeLabel"
          value={grade}
          onChange={setGrade}
          options={ALL_GRADES.map((option) => ({ value: option, label: gradeName(option) }))}
        />
        <Choice
          legend="Paralelo"
          name="parallelChoice"
          value={parallel}
          onChange={setParallel}
          options={[
            ...PARALLELS.map((option) => ({ value: option, label: option })),
            { value: OTHER, label: "Otro" },
          ]}
        >
          {parallel === OTHER ? (
            <Field
              label="Escriba el paralelo"
              required
              value={otherParallel}
              onChange={(event) => setOtherParallel(event.target.value)}
            />
          ) : null}
        </Choice>
      </div>

      <Panel className="flex w-full flex-none flex-col gap-5 sm:max-w-[28rem] xl:w-[21rem]">
        <div aria-live="polite">
          <h2 className="text-3xl tracking-tight">{title}</h2>
          <p className="mt-1 text-soft">
            {yearLabel ? `Año lectivo ${yearLabel}` : "Falta el año lectivo"}
          </p>
        </div>
        <div>
          <h3 className="mb-1">{SUBNIVEL_LABELS[subnivel]}</h3>
          <p className="text-soft">{SUBNIVEL_HINTS[subnivel]}</p>
        </div>
        <div>
          <h3 className="mb-1">Tres trimestres con siete materias</h3>
          <ul className="text-soft">
            {SUBJECTS.map((subject) => (
              <li key={subject.code}>{subject.name}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-1">Actividades para empezar</h3>
          <p className="text-soft">
            {DEFAULT_APORTE_ACTIVITIES.map((activity) => activity.name).join(", ")}, proyecto y
            evaluación sumativa. Después puede añadir las suyas.
          </p>
        </div>
        <FormError>{state.error}</FormError>
        <Button type="submit" large disabled={pending}>
          {pending ? "Preparando el curso…" : `Crear ${title}`}
        </Button>
      </Panel>
    </form>
  );
}

function GradeFields({ gradeLabel, parallel }: { gradeLabel: string; parallel: string }) {
  const [grade, setGrade] = useState(gradeLabel);
  const subnivel: Subnivel = subnivelForGrade(grade) ?? "BASICA_MEDIA";
  // Un curso creado antes puede tener un grado escrito a mano.
  const isLegacy = !ALL_GRADES.includes(gradeLabel);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Grado"
          name="gradeLabel"
          required
          value={grade}
          onChange={(event) => setGrade(event.target.value)}
        >
          {isLegacy ? <option value={gradeLabel}>{gradeLabel} (actual)</option> : null}
          {SUBNIVELES.map((level) => (
            <optgroup key={level} label={SUBNIVEL_LABELS[level]}>
              {GRADES_BY_SUBNIVEL[level].map((option) => (
                <option key={option} value={option}>
                  {gradeName(option)}
                </option>
              ))}
            </optgroup>
          ))}
        </SelectField>
        <Field label="Paralelo" name="parallel" required defaultValue={parallel} />
      </div>
      <div>
        <h3>{SUBNIVEL_LABELS[subnivel]}</h3>
        <p className="mt-1 text-soft">{SUBNIVEL_HINTS[subnivel]}</p>
      </div>
    </>
  );
}

export function CourseSettingsForm({
  course,
}: {
  course: { id: string; gradeLabel: string; parallel: string };
}) {
  const [state, formAction] = useActionState<
    ActionState & { ok?: boolean },
    FormData
  >(
    async (_previous, formData) =>
      (await updateCourseSettings(course.id, formData)) ?? {},
    {},
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <GradeFields gradeLabel={course.gradeLabel} parallel={course.parallel} />
      <FormError>{state.error}</FormError>
      <FormSaved>{state.ok ? "Cambios guardados." : null}</FormSaved>
      <Button type="submit" className="self-start">
        Guardar curso
      </Button>
    </form>
  );
}
