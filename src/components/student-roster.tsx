"use client";

import { useState } from "react";
import { deleteStudent } from "@/app/actions";
import { AddStudentForm } from "./student-forms";
import { Button, Chip, SectionHeading } from "./ui";

type RosterStudent = { id: string; fullName: string };

export function StudentRoster({
  courseId,
  students,
}: {
  courseId: string;
  students: RosterStudent[];
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="app-card rounded-2xl p-5 sm:p-6">
      <SectionHeading
        title="Nómina"
        description="Los estudiantes se guardan al añadirlos."
        actions={
          <Chip tone={students.length ? "accent" : "neutral"}>
            {students.length} estudiante{students.length === 1 ? "" : "s"}
          </Chip>
        }
      />

      <AddStudentForm courseId={courseId} />

      {students.length === 0 ? (
        <p className="text-muted mt-5 text-sm">Aún no hay estudiantes en la nómina.</p>
      ) : (
        <>
          <Button
            variant="secondary"
            size="sm"
            className="mt-5"
            aria-expanded={expanded}
            aria-controls="student-roster-list"
            onClick={() => setExpanded((current) => !current)}
          >
            <span aria-hidden="true">{expanded ? "⌃" : "⌄"}</span>
            {expanded ? "Ocultar estudiantes" : "Ver estudiantes"}
          </Button>

          {expanded ? (
            <ol
              id="student-roster-list"
              className="animate-unfold mt-4 divide-y overflow-hidden rounded-xl border"
            >
              {students.map((student, index) => (
                <li
                  key={student.id}
                  className="app-card-muted flex min-h-12 items-center gap-3 px-3.5 py-2"
                >
                  <span className="text-muted grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular-nums">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {student.fullName}
                  </span>
                  <form action={deleteStudent.bind(null, student.id)}>
                    <Button type="submit" variant="danger" size="sm">
                      Eliminar
                    </Button>
                  </form>
                </li>
              ))}
            </ol>
          ) : null}
        </>
      )}
    </section>
  );
}
