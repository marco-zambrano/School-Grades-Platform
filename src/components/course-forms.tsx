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
  GRADES_BY_SUBNIVEL,
  SUBNIVELES,
  SUBNIVEL_HINTS,
  SUBNIVEL_LABELS,
  subnivelForGrade,
  type Subnivel,
} from "@/lib/subjects";
import { Button, Field, SelectField } from "./ui";

const ALL_GRADES = SUBNIVELES.flatMap((subnivel) => GRADES_BY_SUBNIVEL[subnivel]);

type SchoolYearValues = {
  id?: string;
  label: string;
  institutionName: string;
  amieCode: string;
  district: string;
  principalName: string;
  jornada: string;
};

function FormError({ error }: { error?: string }) {
  if (!error) return null;
  return <p className="text-danger animate-rise text-sm font-semibold">{error}</p>;
}

function Saved({ saved }: { saved: boolean }) {
  if (!saved) return null;
  return (
    <p className="text-accent animate-rise text-sm font-semibold">Cambios guardados.</p>
  );
}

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
        options={JORNADAS.map((jornada) => ({ value: jornada, label: jornada }))}
      />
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
  const [state, formAction] = useActionState<ActionState, FormData>(
    async (_previous, formData) => (await createSchoolYear(formData)) ?? {},
    {},
  );
  const [showInstitution, setShowInstitution] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      <Field
        label="Año lectivo"
        name="label"
        required
        placeholder="2026 - 2027"
        hint="Como debe aparecer impreso en la libreta."
      />

      <div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={showInstitution}
          onClick={() => setShowInstitution((open) => !open)}
        >
          <span aria-hidden="true">{showInstitution ? "⌃" : "⌄"}</span>
          Datos del encabezado de la libreta
        </Button>
        {showInstitution ? (
          <div className="animate-unfold mt-4">
            <InstitutionFields />
          </div>
        ) : (
          <input
            type="hidden"
            name="institutionName"
            value={DEFAULT_INSTITUTION.institutionName}
          />
        )}
      </div>

      <FormError error={state.error} />
      <Button type="submit">Crear año lectivo</Button>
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
    <form action={formAction} className="space-y-5">
      <Field label="Año lectivo" name="label" required defaultValue={year.label} />
      <InstitutionFields values={year} />
      <FormError error={state.error} />
      <Saved saved={Boolean(state.ok)} />
      <Button type="submit">Guardar año lectivo</Button>
    </form>
  );
}

function GradeFields({
  gradeLabel,
  parallel,
}: {
  gradeLabel?: string;
  parallel?: string;
}) {
  const [grade, setGrade] = useState(gradeLabel ?? ALL_GRADES[3]);
  const subnivel: Subnivel = subnivelForGrade(grade) ?? "BASICA_MEDIA";
  // Un curso creado antes puede tener un grado escrito a mano.
  const legacyGrade = gradeLabel && !ALL_GRADES.includes(gradeLabel) ? gradeLabel : null;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Grado</span>
          <select
            name="gradeLabel"
            required
            value={grade}
            onChange={(event) => setGrade(event.target.value)}
            className="form-control w-full rounded-xl px-3.5 py-2.5"
          >
            {legacyGrade ? (
              <option value={legacyGrade}>{legacyGrade} (actual)</option>
            ) : null}
            {SUBNIVELES.map((level) => (
              <optgroup key={level} label={SUBNIVEL_LABELS[level]}>
                {GRADES_BY_SUBNIVEL[level].map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <Field
          label="Paralelo"
          name="parallel"
          required
          placeholder="A"
          defaultValue={parallel}
        />
      </div>
      <div className="app-card-muted rounded-xl border px-4 py-3">
        <p className="text-sm font-semibold">{SUBNIVEL_LABELS[subnivel]}</p>
        <p className="text-muted mt-1 text-xs leading-relaxed">
          {SUBNIVEL_HINTS[subnivel]}
        </p>
      </div>
    </>
  );
}

export function CourseForm({ years }: { years: { id: string; label: string }[] }) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    async (_previous, formData) => (await createCourse(formData)) ?? {},
    {},
  );

  return (
    <form action={formAction} className="space-y-5">
      <SelectField
        label="Año lectivo"
        name="schoolYearId"
        required
        options={years.map((year) => ({ value: year.id, label: year.label }))}
      />
      <GradeFields />
      <FormError error={state.error} />
      <Button type="submit">Crear curso</Button>
    </form>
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
    <form action={formAction} className="space-y-5">
      <GradeFields gradeLabel={course.gradeLabel} parallel={course.parallel} />
      <FormError error={state.error} />
      <Saved saved={Boolean(state.ok)} />
      <Button type="submit">Guardar curso</Button>
    </form>
  );
}
