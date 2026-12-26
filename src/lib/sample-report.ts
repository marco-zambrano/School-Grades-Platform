import { computeTrimesterAverage, reportEquivalencia } from "./grades";
import type { StudentReport } from "./reports";
import { SUBJECTS } from "./subjects";

/** Libreta inventada que acompaña a la pantalla de entrada. */
const AVERAGES = [7.97, 8.21, 8.31, 7.52, 7.78, 8.92, 8.27];
const average = computeTrimesterAverage(AVERAGES);

export const SAMPLE_REPORT: StudentReport = {
  student: { id: "ejemplo", fullName: "Ana Mora" },
  course: { id: "ejemplo", gradeLabel: "SEXTO", parallel: "A", subnivel: "BASICA_MEDIA" },
  schoolYear: {
    label: "2026-2027",
    institutionName: "Unidad Educativa Ejemplo",
    amieCode: "00X00000",
    district: "",
    principalName: "",
    jornada: "MATUTINA",
  },
  teacherName: "",
  trimesters: [
    {
      number: 1,
      average,
      averageLetter: null,
      equivalencia: reportEquivalencia(average, "BASICA_MEDIA"),
      subjects: SUBJECTS.map((subject, index) => ({
        code: subject.code,
        name: subject.name,
        average: AVERAGES[index],
        letter: null,
        equivalencia: reportEquivalencia(AVERAGES[index], "BASICA_MEDIA"),
      })),
      asistencia: {
        totalDays: null,
        diasAsistidos: null,
        faltasJustificadas: 0,
        faltasInjustificadas: 0,
        atrasos: 0,
      },
      acompanamiento: { marks: {}, total: null, letter: null, equivalencia: "", descriptivo: "" },
      animacionLectura: null,
      computacion: null,
      observaciones: "",
    },
  ],
  annual: {
    subjects: [],
    average: null,
    averageLetter: null,
    equivalencia: "",
    promoted: false,
    nextGrade: "",
  },
};
