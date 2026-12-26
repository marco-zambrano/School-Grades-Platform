"use client";

import { useState, useTransition } from "react";
import { deleteStudent } from "@/app/actions";
import { Button } from "./ui";

type Student = { id: string; fullName: string; average: string; low: string };

export function StudentList({
  students,
  averageLabel,
}: {
  students: Student[];
  averageLabel: string;
}) {
  const [askingId, setAskingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section aria-label="Lista del curso" className="min-w-0 flex-1">
      <div className="flex items-end justify-between gap-4 border-b border-edge pb-2 text-sm font-medium text-soft">
        <span>
          {students.length} {students.length === 1 ? "estudiante" : "estudiantes"}
        </span>
        <span className="mr-[6.4rem] text-right">{averageLabel}</span>
      </div>
      <ol>
        {students.map((student, index) => (
          <li
            key={student.id}
            className="flex min-h-[3.67rem] flex-wrap items-center gap-x-4 gap-y-2 border-b py-1.5"
          >
            <span className="w-6 flex-none tabular-nums text-soft">{index + 1}</span>
            <span className="min-w-0 flex-1 leading-tight">
              <strong className="text-lg font-semibold leading-tight">{student.fullName}</strong>
              {student.low ? (
                <span className="block text-sm font-medium text-low">{student.low}</span>
              ) : null}
            </span>
            {askingId === student.id ? (
              <span className="flex flex-wrap items-center gap-3">
                <span className="font-medium text-low">Se borran también sus notas</span>
                <Button variant="secondary" onClick={() => setAskingId(null)}>
                  No quitar
                </Button>
                <Button
                  variant="danger"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await deleteStudent(student.id);
                      setAskingId(null);
                    })
                  }
                >
                  Sí, quitar
                </Button>
              </span>
            ) : (
              <>
                <span className="flex-none text-right text-lg font-medium tabular-nums">
                  {student.average}
                </span>
                <Button
                  variant="secondary"
                  aria-label={`Quitar a ${student.fullName}`}
                  className="w-[5.4rem]"
                  onClick={() => setAskingId(student.id)}
                >
                  Quitar
                </Button>
              </>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
