"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutTeacher } from "@/app/actions";
import type { CourseLink } from "@/lib/queries";
import { LetterToggle, ThemeChoice } from "./preferences";
import { Mark } from "./ui";

const itemClass =
  "row-link flex min-h-[2.67rem] w-full items-center px-3.5 py-1.5 text-left leading-tight";

function Item({ href, active, children }: { href: string; active: boolean; children: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`${itemClass} ${active ? "bg-fill-strong font-semibold" : ""}`}
    >
      {children}
    </Link>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="mb-1 px-3.5 text-sm text-soft">{title}</p>
      {children}
    </div>
  );
}

/** Pie del menú: tamaño de letra, colores y salida. */
export function SideFooter({ teacherName }: { teacherName: string }) {
  return (
    <div className="mt-auto flex flex-col gap-2 pt-6">
      <LetterToggle className={itemClass} />
      <div className="px-1.5">
        <ThemeChoice />
      </div>
      <form action={logoutTeacher} className="flex items-center justify-between gap-3 pl-3.5">
        <span className="min-w-0 truncate text-soft">{teacherName}</span>
        <button type="submit" className="row-link min-h-[2.67rem] flex-none px-3.5">
          Salir
        </button>
      </form>
    </div>
  );
}

export const sideClass =
  "no-print flex w-full flex-none flex-col bg-wash px-4 py-3 lg:sticky lg:top-0 lg:h-dvh lg:w-[16rem] lg:overflow-y-auto slim-scroll lg:py-6";

export function SideNav({
  courses,
  teacherName,
}: {
  courses: CourseLink[];
  teacherName: string;
}) {
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);

  // Al poner notas, el menú de actividades ocupa este lugar.
  if (/\/trimestres\/\d\/(?!registro)/.test(pathname)) return null;

  const open = openAt === pathname;
  const current = courses.find((course) => pathname.includes(course.id)) ?? courses[0];
  const others = courses.filter((course) => course !== current);
  const base = current ? `/cursos/${current.id}` : "";

  return (
    <div className={sideClass}>
      <div className="flex items-center justify-between lg:mb-7 lg:px-3.5">
        <Link href="/" className="flex min-h-[2.67rem] items-center rounded-lg">
          <Mark />
        </Link>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpenAt(open ? null : pathname)}
          className="btn btn-secondary lg:hidden"
        >
          {open ? "Cerrar" : "Menú"}
        </button>
      </div>

      <div className={`${open ? "flex pt-4" : "hidden"} flex-1 flex-col lg:flex`}>
        <nav aria-label="Principal" className="flex flex-col gap-6">
          <Item href="/" active={pathname === "/"}>
            Inicio
          </Item>
          {current ? (
            <Group title={current.title}>
              <Item href={base} active={pathname === base}>
                Materias
              </Item>
              <Item href={`${base}/estudiantes`} active={pathname === `${base}/estudiantes`}>
                Estudiantes
              </Item>
              <Item
                href={`${base}/trimestres/${current.trimester}/registro`}
                active={pathname.endsWith("/registro")}
              >
                Asistencia y comportamiento
              </Item>
              <Item
                href={`${base}/reportes`}
                active={pathname.startsWith(`${base}/reportes`)}
              >
                Libretas para imprimir
              </Item>
              <Item href={`${base}/ajustes`} active={pathname === `${base}/ajustes`}>
                Ajustes del curso
              </Item>
            </Group>
          ) : null}
          <Group title={current ? "Otros cursos" : "Cursos"}>
            {others.map((course) => (
              <Item key={course.id} href={`/cursos/${course.id}`} active={false}>
                {course.yearLabel === current?.yearLabel
                  ? course.title
                  : `${course.title}, ${course.yearLabel}`}
              </Item>
            ))}
            <Item href="/cursos/nuevo" active={pathname === "/cursos/nuevo"}>
              Crear un curso
            </Item>
          </Group>
        </nav>
        <SideFooter teacherName={teacherName} />
      </div>
    </div>
  );
}
