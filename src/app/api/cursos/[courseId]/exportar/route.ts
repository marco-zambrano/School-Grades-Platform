import ExcelJS from "exceljs";
import { auth } from "@/auth";
import {
  acompanamientoLetter,
  acompanamientoTotal,
  comportamientoDescriptivo,
  diasAsistidos,
  summarizeStudent,
  type SkillMarks,
} from "@/lib/grades";
import { getCourseConsolidated, loadCourse } from "@/lib/reports";
import {
  ACTIVITY_TYPES,
  SKILLS,
  SUBJECTS,
  activityTypeLabel,
  isSubnivel,
  subjectName,
  subjectShortName,
  trimesterLabel,
} from "@/lib/subjects";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/cursos/[courseId]/exportar">,
) {
  const session = await auth();
  const { courseId } = await params;
  if (!session?.user?.id) return new Response("No autorizado", { status: 401 });

  const course = await loadCourse(session.user.id, courseId);
  const consolidated = await getCourseConsolidated(session.user.id, courseId);
  const subnivel = isSubnivel(course.subnivel) ? course.subnivel : "BASICA_MEDIA";
  const isMedia = subnivel === "BASICA_MEDIA";

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Libreta de notas";

  // Hoja consolidada, equivalente a la sábana del libro original.
  const summary = workbook.addWorksheet("Consolidado");
  const subjectHeaders = [1, 2, 3].flatMap((number) => [
    ...SUBJECTS.map((subject) => `T${number} ${subjectShortName(subject.code)}`),
    `T${number} promedio`,
  ]);
  summary.addRow([
    `${course.gradeLabel} ${course.parallel}`,
    course.schoolYear.label,
  ]);
  summary.addRow(["Estudiante", ...subjectHeaders, "Promedio anual"]);
  for (const row of consolidated.rows) {
    summary.addRow([
      row.fullName,
      ...row.byTrimester.flatMap((averages, index) => [
        ...averages.map((value) => value ?? ""),
        row.trimesterAverages[index] ?? "",
      ]),
      row.annualAverage ?? "",
    ]);
  }
  summary.getRow(1).font = { bold: true, size: 12 };
  summary.getRow(2).font = { bold: true };
  summary.views = [{ state: "frozen", ySplit: 2, xSplit: 1 }];
  summary.columns.forEach((column, index) => {
    column.width = index === 0 ? 32 : 12;
  });

  for (const trimester of course.trimesters) {
    for (const subject of [...trimester.subjects].sort(
      (a, b) =>
        SUBJECTS.findIndex((s) => s.code === a.subjectCode) -
        SUBJECTS.findIndex((s) => s.code === b.subjectCode),
    )) {
      const sheet = workbook.addWorksheet(
        `T${trimester.number} ${subjectShortName(subject.subjectCode)}`.slice(0, 31),
      );
      const aportes = subject.activities.filter(
        (activity) =>
          activity.type === ACTIVITY_TYPES.INDIVIDUAL ||
          activity.type === ACTIVITY_TYPES.GRUPAL,
      );
      const proyecto = subject.activities.find(
        (activity) => activity.type === ACTIVITY_TYPES.PROYECTO,
      );
      const sumativa = subject.activities.find(
        (activity) => activity.type === ACTIVITY_TYPES.SUMATIVA,
      );
      const refuerzos = subject.activities.filter((activity) =>
        activity.type.startsWith("REFUERZO_"),
      );

      sheet.addRow([
        `${course.gradeLabel} ${course.parallel}`,
        course.schoolYear.label,
        trimesterLabel(trimester.number),
        subjectName(subject.subjectCode),
      ]);
      sheet.addRow([
        "Estudiante",
        ...aportes.map((activity) => activity.name),
        ...(isMedia ? ["Aportes 70%"] : []),
        ...(proyecto ? ["Proyecto"] : []),
        ...(sumativa ? ["Sumativa"] : []),
        ...(isMedia ? ["Evaluación 30%"] : []),
        ...refuerzos.map((activity) => activityTypeLabel(activity.type)),
        "Promedio",
      ]);

      function valueFor(activityId: string, studentId: string) {
        const activity = subject.activities.find((item) => item.id === activityId);
        return (
          activity?.grades.find((grade) => grade.studentId === studentId)?.value ??
          null
        );
      }

      for (const student of course.students) {
        const scores = subject.activities.map((activity) => ({
          type: activity.type,
          value: valueFor(activity.id, student.id),
        }));
        const result = summarizeStudent(scores, subnivel);
        sheet.addRow([
          student.fullName,
          ...aportes.map((activity) => valueFor(activity.id, student.id) ?? ""),
          ...(isMedia ? [result.aportes70 ?? ""] : []),
          ...(proyecto ? [valueFor(proyecto.id, student.id) ?? ""] : []),
          ...(sumativa ? [valueFor(sumativa.id, student.id) ?? ""] : []),
          ...(isMedia ? [result.eval30 ?? ""] : []),
          ...refuerzos.map((activity) => valueFor(activity.id, student.id) ?? ""),
          result.subjectAverage ?? "",
        ]);
      }

      sheet.getRow(1).font = { bold: true, size: 12 };
      sheet.getRow(2).font = { bold: true };
      sheet.views = [{ state: "frozen", ySplit: 2, xSplit: 1 }];
      sheet.columns.forEach((column, index) => {
        column.width = index === 0 ? 32 : 14;
      });
    }

    // Asistencia, acompañamiento y observaciones del trimestre.
    const registro = workbook.addWorksheet(`T${trimester.number} registro`);
    registro.addRow([
      `${course.gradeLabel} ${course.parallel}`,
      trimesterLabel(trimester.number),
      trimester.totalDays ? `${trimester.totalDays} días laborables` : "",
    ]);
    registro.addRow([
      "Estudiante",
      "Días asistidos",
      "Faltas justificadas",
      "Faltas injustificadas",
      "Atrasos",
      ...SKILLS.map((skill) => skill.name),
      "Total",
      "Equivalencia",
      "Comportamiento descriptivo",
      "Animación a la lectura",
      "Computación",
      "Observaciones",
    ]);
    for (const student of course.students) {
      const record = trimester.records.find(
        (item) => item.studentId === student.id,
      );
      const marks: SkillMarks = {};
      for (const skill of SKILLS) {
        const value = record?.[skill.field];
        marks[skill.field] = typeof value === "string" ? value : null;
      }
      registro.addRow([
        student.fullName,
        diasAsistidos(
          trimester.totalDays,
          record?.faltasJustificadas ?? 0,
          record?.faltasInjustificadas ?? 0,
        ) ?? "",
        record?.faltasJustificadas ?? 0,
        record?.faltasInjustificadas ?? 0,
        record?.atrasos ?? 0,
        ...SKILLS.map((skill) => marks[skill.field] ?? ""),
        acompanamientoTotal(marks) ?? "",
        acompanamientoLetter(marks) ?? "",
        comportamientoDescriptivo(marks),
        record?.animacionLectura ?? "",
        record?.computacion ?? "",
        record?.observaciones ?? "",
      ]);
    }
    registro.getRow(1).font = { bold: true, size: 12 };
    registro.getRow(2).font = { bold: true };
    registro.views = [{ state: "frozen", ySplit: 2, xSplit: 1 }];
    registro.columns.forEach((column, index) => {
      column.width = index === 0 ? 32 : 14;
    });
  }

  const file = await workbook.xlsx.writeBuffer();
  const filename = `libreta-${course.gradeLabel}-${course.parallel}-${course.schoolYear.label}.xlsx`
    .replaceAll(" ", "-")
    .replaceAll("/", "-");
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
