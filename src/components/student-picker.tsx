"use client";

import { useRouter } from "next/navigation";
import { SelectField } from "./ui";

/** En pantallas pequeñas la lista de estudiantes se elige aquí. */
export function StudentPicker({
  basePath,
  students,
  selectedId,
  sheet,
}: {
  basePath: string;
  students: { id: string; fullName: string }[];
  selectedId: string;
  sheet: string;
}) {
  const router = useRouter();
  return (
    <SelectField
      label="Estudiante"
      value={selectedId}
      onChange={(event) =>
        router.push(`${basePath}/${event.target.value}?hoja=${sheet}`, { scroll: false })
      }
    >
      {students.map((student) => (
        <option key={student.id} value={student.id}>
          {student.fullName}
        </option>
      ))}
    </SelectField>
  );
}
