"use server";

import { hash } from "bcryptjs";
import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "@/auth";
import { seedCourseGradebooks } from "@/lib/bootstrap-course";
import { parseGradeInput } from "@/lib/grades";
import { DEFAULT_INSTITUTION } from "@/lib/institution";
import { prisma } from "@/lib/prisma";
import {
  APORTE_TYPES,
  SKILLS,
  isLetterGrade,
  isSkillMark,
  isSubnivel,
  subnivelForGrade,
  type ActivityType,
} from "@/lib/subjects";

export type ActionState = { error?: string };

/** Los cursos y las nóminas salen en el menú: se refresca toda la app. */
function refreshApp() {
  revalidatePath("/(app)", "layout");
}

async function teacherId() {
  const session = await auth();
  if (!session?.user?.id) redirect("/entrar");
  return session.user.id;
}

export async function registerTeacher(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!name || !email || password.length < 6) {
    return { error: "Complete nombre, correo y una contraseña de al menos 6 caracteres." };
  }
  const exists = await prisma.teacher.findUnique({ where: { email } });
  if (exists) {
    return { error: "Ese correo ya está registrado. Entre con su cuenta." };
  }
  const passwordHash = await hash(password, 10);
  await prisma.teacher.create({ data: { name, email, passwordHash } });
  try {
    await signIn("credentials", { email, password, redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "La cuenta se creó, pero no se pudo entrar. Intente en Entrar." };
    }
    throw error;
  }
}

export async function loginTeacher(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  try {
    await signIn("credentials", { email, password, redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Correo o contraseña incorrectos." };
    }
    throw error;
  }
}

export async function logoutTeacher() {
  await signOut({ redirectTo: "/entrar" });
}

function institutionFields(formData: FormData) {
  return {
    institutionName: String(formData.get("institutionName") ?? "").trim(),
    amieCode: String(formData.get("amieCode") ?? "").trim(),
    district: String(formData.get("district") ?? "").trim(),
    principalName: String(formData.get("principalName") ?? "").trim(),
    jornada: String(formData.get("jornada") ?? "MATUTINA").trim(),
  };
}

export async function createSchoolYear(formData: FormData) {
  const id = await teacherId();
  const label = String(formData.get("label") ?? "").trim();
  if (!label) return { error: "Escriba el año lectivo, por ejemplo 2026-2027." };
  try {
    await prisma.schoolYear.create({
      data: { teacherId: id, label, ...institutionFields(formData) },
    });
  } catch {
    return { error: "Ese año lectivo ya existe en su cuenta." };
  }
  refreshApp();
  redirect("/cursos/nuevo");
}

export async function updateSchoolYear(yearId: string, formData: FormData) {
  const id = await teacherId();
  const label = String(formData.get("label") ?? "").trim();
  if (!label) return { error: "Escriba el año lectivo." };
  const year = await prisma.schoolYear.findFirst({
    where: { id: yearId, teacherId: id },
  });
  if (!year) return { error: "No se encontró ese año lectivo." };
  try {
    await prisma.schoolYear.update({
      where: { id: yearId },
      data: { label, ...institutionFields(formData) },
    });
  } catch {
    return { error: "Ya existe otro año lectivo con esa etiqueta." };
  }
  refreshApp();
  return { ok: true };
}

/** Busca el año del docente o crea uno con los datos de la institución ya usados. */
async function findOrCreateYear(teacher: string, yearId: string, newLabel: string) {
  if (!newLabel) {
    return prisma.schoolYear.findFirst({ where: { id: yearId, teacherId: teacher } });
  }
  const existing = await prisma.schoolYear.findFirst({
    where: { teacherId: teacher, label: newLabel },
  });
  if (existing) return existing;
  const latest = await prisma.schoolYear.findFirst({
    where: { teacherId: teacher },
    orderBy: { label: "desc" },
  });
  const { institutionName, amieCode, district, principalName, jornada } =
    latest ?? DEFAULT_INSTITUTION;
  return prisma.schoolYear.create({
    data: {
      teacherId: teacher,
      label: newLabel,
      institutionName,
      amieCode,
      district,
      principalName,
      jornada,
    },
  });
}

export async function createCourse(formData: FormData) {
  const id = await teacherId();
  const schoolYearId = String(formData.get("schoolYearId") ?? "");
  const newYear = String(formData.get("newYear") ?? "").trim();
  const gradeLabel = String(formData.get("gradeLabel") ?? "").trim();
  const parallel = String(formData.get("parallel") ?? "").trim().toUpperCase();
  const requestedSubnivel = String(formData.get("subnivel") ?? "").trim();
  if (!schoolYearId && !newYear) {
    return { error: "Escriba el año lectivo, por ejemplo 2026-2027." };
  }
  if (!gradeLabel || !parallel) {
    return { error: "Elija el grado y el paralelo." };
  }
  const subnivel = isSubnivel(requestedSubnivel)
    ? requestedSubnivel
    : (subnivelForGrade(gradeLabel) ?? "BASICA_MEDIA");
  const year = await findOrCreateYear(id, schoolYearId, newYear);
  if (!year) return { error: "No se encontró ese año lectivo." };
  let course;
  try {
    course = await prisma.course.create({
      data: { schoolYearId: year.id, gradeLabel, parallel, subnivel },
    });
  } catch {
    return { error: "Ese curso ya existe en el año lectivo seleccionado." };
  }
  await seedCourseGradebooks(course.id);
  refreshApp();
  redirect(`/cursos/${course.id}/estudiantes`);
}

export async function addStudent(courseId: string, formData: FormData) {
  const id = await teacherId();
  const fullName = String(formData.get("fullName") ?? "").trim();
  if (!fullName) return { error: "Escriba el nombre del estudiante." };
  const course = await prisma.course.findFirst({
    where: { id: courseId, schoolYear: { teacherId: id } },
    include: { students: { orderBy: { sortOrder: "desc" }, take: 1 } },
  });
  if (!course) return { error: "Curso no encontrado." };
  const nextOrder = (course.students[0]?.sortOrder ?? 0) + 1;
  await prisma.student.create({
    data: { courseId, fullName, sortOrder: nextOrder },
  });
  refreshApp();
  return { ok: true, added: 1 };
}

export async function deleteStudent(studentId: string) {
  const id = await teacherId();
  const student = await prisma.student.findFirst({
    where: { id: studentId, course: { schoolYear: { teacherId: id } } },
  });
  if (!student) return;
  await prisma.student.delete({ where: { id: studentId } });
  refreshApp();
}

export async function addActivity(
  subjectGradebookId: string,
  formData: FormData,
) {
  const id = await teacherId();
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "") as ActivityType;
  if (!name) return { error: "Escriba el nombre de la actividad." };
  if (!APORTE_TYPES.includes(type)) {
    return { error: "Elija si es individual o grupal." };
  }
  const book = await prisma.subjectGradebook.findFirst({
    where: {
      id: subjectGradebookId,
      trimester: { course: { schoolYear: { teacherId: id } } },
    },
    include: { activities: true, trimester: true },
  });
  if (!book) return { error: "Materia no encontrada." };
  const aportes = book.activities.filter((a) =>
    APORTE_TYPES.includes(a.type as ActivityType),
  );
  const maxOrder = aportes.reduce((m, a) => Math.max(m, a.sortOrder), -1);
  const activity = await prisma.activity.create({
    data: {
      subjectGradebookId: book.id,
      name,
      type,
      sortOrder: maxOrder + 1,
      locked: false,
    },
  });
  revalidatePath(
    `/cursos/${book.trimester.courseId}/trimestres/${book.trimester.number}/${book.subjectCode}`,
  );
  return { ok: true, id: activity.id };
}

export async function deleteActivity(activityId: string) {
  const id = await teacherId();
  const activity = await prisma.activity.findFirst({
    where: {
      id: activityId,
      subjectGradebook: {
        trimester: { course: { schoolYear: { teacherId: id } } },
      },
    },
    include: { subjectGradebook: { include: { trimester: true } } },
  });
  if (!activity || activity.locked) return { error: "No se puede borrar esta actividad." };
  await prisma.activity.delete({ where: { id: activityId } });
  revalidatePath(
    `/cursos/${activity.subjectGradebook.trimester.courseId}/trimestres/${activity.subjectGradebook.trimester.number}/${activity.subjectGradebook.subjectCode}`,
  );
}

/** Guarda las notas en un solo envío: una al escribir, muchas al pegar desde Excel. */
export async function saveGrades(
  items: { activityId: string; studentId: string; raw: string }[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = await teacherId();
  const course = { schoolYear: { teacherId: id } };
  const activities = await prisma.activity.findMany({
    where: {
      id: { in: items.map((item) => String(item.activityId)) },
      subjectGradebook: { trimester: { course } },
    },
    include: { subjectGradebook: { include: { trimester: true } } },
  });
  const students = await prisma.student.findMany({
    where: { id: { in: items.map((item) => String(item.studentId)) }, course },
  });

  const paths = new Set<string>();
  const writes = [];
  for (const item of items) {
    const parsed = parseGradeInput(String(item.raw));
    if (!parsed.ok) return parsed;
    const activity = activities.find((a) => a.id === item.activityId);
    const student = students.find((s) => s.id === item.studentId);
    const trimester = activity?.subjectGradebook.trimester;
    if (!activity || !student || trimester?.courseId !== student.courseId) {
      return { ok: false, error: "No se pudo guardar la nota." };
    }
    paths.add(
      `/cursos/${student.courseId}/trimestres/${trimester.number}/${activity.subjectGradebook.subjectCode}`,
    );
    // Se escribe con los ids ya verificados: `items` llega del cliente y podría
    // traer un filtro de Prisma en lugar de un texto.
    const cell = { activityId: activity.id, studentId: student.id };
    writes.push(
      parsed.value === null
        ? prisma.grade.deleteMany({ where: cell })
        : prisma.grade.upsert({
            where: { activityId_studentId: cell },
            create: { ...cell, value: parsed.value },
            update: { value: parsed.value },
          }),
    );
  }
  await prisma.$transaction(writes);
  for (const path of paths) revalidatePath(path);
  return { ok: true };
}

export async function updateCourseSettings(
  courseId: string,
  formData: FormData,
) {
  const id = await teacherId();
  const gradeLabel = String(formData.get("gradeLabel") ?? "").trim();
  const parallel = String(formData.get("parallel") ?? "").trim().toUpperCase();
  const requestedSubnivel = String(formData.get("subnivel") ?? "").trim();
  if (!gradeLabel || !parallel) {
    return { error: "Complete grado y paralelo." };
  }
  const course = await prisma.course.findFirst({
    where: { id: courseId, schoolYear: { teacherId: id } },
  });
  if (!course) return { error: "Curso no encontrado." };
  const subnivel = isSubnivel(requestedSubnivel)
    ? requestedSubnivel
    : (subnivelForGrade(gradeLabel) ?? course.subnivel);
  try {
    await prisma.course.update({
      where: { id: courseId },
      data: { gradeLabel, parallel, subnivel },
    });
  } catch {
    return { error: "Ya existe otro curso con ese grado y paralelo." };
  }
  refreshApp();
  return { ok: true };
}

/** Pega la nómina completa: un estudiante por línea. */
export async function addStudentsBulk(courseId: string, formData: FormData) {
  const id = await teacherId();
  const raw = String(formData.get("names") ?? "");
  const names = raw
    .split("\n")
    .map((line) => line.replace(/^\s*\d+[.)\-\s]+/, "").trim())
    .filter((line) => line.length > 0);
  if (names.length === 0) {
    return { error: "Pegue al menos un nombre, uno por línea." };
  }
  const course = await prisma.course.findFirst({
    where: { id: courseId, schoolYear: { teacherId: id } },
    include: { students: { orderBy: { sortOrder: "desc" }, take: 1 } },
  });
  if (!course) return { error: "Curso no encontrado." };
  let order = (course.students[0]?.sortOrder ?? 0) + 1;
  await prisma.student.createMany({
    data: names.map((fullName) => ({
      courseId,
      fullName,
      sortOrder: order++,
    })),
  });
  refreshApp();
  return { ok: true, added: names.length };
}

export async function updateTrimesterDays(
  courseId: string,
  trimesterNumber: number,
  formData: FormData,
) {
  const id = await teacherId();
  const raw = String(formData.get("totalDays") ?? "").trim();
  const totalDays = raw === "" ? null : Number(raw);
  if (totalDays !== null && (!Number.isInteger(totalDays) || totalDays < 0)) {
    return { error: "Escriba un número entero de días." };
  }
  const trimester = await prisma.trimesterGradebook.findFirst({
    where: {
      courseId,
      number: trimesterNumber,
      course: { schoolYear: { teacherId: id } },
    },
  });
  if (!trimester) return { error: "Trimestre no encontrado." };
  await prisma.trimesterGradebook.update({
    where: { id: trimester.id },
    data: { totalDays },
  });
  revalidatePath(`/cursos/${courseId}/trimestres/${trimesterNumber}/registro`);
  revalidatePath(`/cursos/${courseId}/reportes`);
  return { ok: true };
}

const SKILL_FIELDS = SKILLS.map((skill) => skill.field) as string[];
const COUNT_FIELDS = ["faltasJustificadas", "faltasInjustificadas", "atrasos"];
const LETTER_FIELDS = ["animacionLectura", "computacion"];

function recordValue(
  field: string,
  raw: string,
): { ok: true; value: string | number | null } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (SKILL_FIELDS.includes(field)) {
    if (trimmed === "") return { ok: true, value: null };
    if (!isSkillMark(trimmed)) return { ok: false, error: "Valor no válido." };
    return { ok: true, value: trimmed };
  }
  if (LETTER_FIELDS.includes(field)) {
    if (trimmed === "") return { ok: true, value: null };
    if (!isLetterGrade(trimmed)) return { ok: false, error: "Letra no válida." };
    return { ok: true, value: trimmed };
  }
  if (COUNT_FIELDS.includes(field)) {
    if (trimmed === "") return { ok: true, value: 0 };
    const n = Number(trimmed);
    if (!Number.isInteger(n) || n < 0 || n > 999) {
      return { ok: false, error: "Escriba un número entero." };
    }
    return { ok: true, value: n };
  }
  if (field === "observaciones") {
    return { ok: true, value: trimmed.slice(0, 1000) };
  }
  return { ok: false, error: "Campo no permitido." };
}

/** Guarda un dato de acompañamiento, asistencia u observación. */
export async function saveRecordField(input: {
  studentId: string;
  trimesterNumber: number;
  field: string;
  raw: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = await teacherId();
  const parsed = recordValue(input.field, input.raw);
  if (!parsed.ok) return parsed;

  const student = await prisma.student.findFirst({
    where: { id: input.studentId, course: { schoolYear: { teacherId: id } } },
  });
  if (!student) return { ok: false, error: "Estudiante no encontrado." };
  const trimester = await prisma.trimesterGradebook.findFirst({
    where: { courseId: student.courseId, number: input.trimesterNumber },
  });
  if (!trimester) return { ok: false, error: "Trimestre no encontrado." };

  const data = { [input.field]: parsed.value };
  await prisma.studentTrimesterRecord.upsert({
    where: {
      studentId_trimesterId: {
        studentId: student.id,
        trimesterId: trimester.id,
      },
    },
    create: { studentId: student.id, trimesterId: trimester.id, ...data },
    update: data,
  });
  revalidatePath(
    `/cursos/${student.courseId}/trimestres/${input.trimesterNumber}/registro`,
  );
  revalidatePath(`/cursos/${student.courseId}/reportes/${student.id}`);
  return { ok: true };
}
