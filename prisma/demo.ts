import { hash } from "bcryptjs";
import { seedCourseGradebooks } from "@/lib/bootstrap-course";
import { DEMO_ACCOUNT } from "@/lib/demo";
import { prisma } from "@/lib/prisma";

const { name, email, password } = DEMO_ACCOUNT;

if (process.env.NODE_ENV === "production") {
  throw new Error("La cuenta demo tiene una contraseña pública: no la cree en producción.");
}

if (await prisma.teacher.findUnique({ where: { email } })) {
  console.log(`La cuenta ${email} ya existe; no se cambió nada.`);
} else {
  const course = await prisma.course.create({
    data: {
      gradeLabel: "QUINTO",
      parallel: "A",
      schoolYear: {
        create: {
          label: "2026-2027",
          teacher: { create: { name, email, passwordHash: await hash(password, 10) } },
        },
      },
      students: {
        create: ["Estudiante Uno", "Estudiante Dos", "Estudiante Tres"].map(
          (fullName, sortOrder) => ({ fullName, sortOrder }),
        ),
      },
    },
  });
  await seedCourseGradebooks(course.id);
  console.log(`Cuenta ${email} creada con un curso de ejemplo.`);
}

await prisma.$disconnect();
