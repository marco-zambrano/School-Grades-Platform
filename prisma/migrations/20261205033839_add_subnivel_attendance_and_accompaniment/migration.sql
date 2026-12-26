-- AlterTable
ALTER TABLE "TrimesterGradebook" ADD COLUMN "totalDays" INTEGER;

-- CreateTable
CREATE TABLE "StudentTrimesterRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "trimesterId" TEXT NOT NULL,
    "faltasJustificadas" INTEGER NOT NULL DEFAULT 0,
    "faltasInjustificadas" INTEGER NOT NULL DEFAULT 0,
    "atrasos" INTEGER NOT NULL DEFAULT 0,
    "animacionLectura" TEXT,
    "computacion" TEXT,
    "autoconocimiento" TEXT,
    "pensamientoCritico" TEXT,
    "tomaDecisiones" TEXT,
    "pensamientoCreativo" TEXT,
    "trabajoEquipo" TEXT,
    "empatia" TEXT,
    "relacionesInterpersonales" TEXT,
    "manejoConflictos" TEXT,
    "manejoEmociones" TEXT,
    "observaciones" TEXT,
    CONSTRAINT "StudentTrimesterRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StudentTrimesterRecord_trimesterId_fkey" FOREIGN KEY ("trimesterId") REFERENCES "TrimesterGradebook" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Course" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "schoolYearId" TEXT NOT NULL,
    "gradeLabel" TEXT NOT NULL,
    "parallel" TEXT NOT NULL,
    "subnivel" TEXT NOT NULL DEFAULT 'BASICA_MEDIA',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Course_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Course" ("createdAt", "gradeLabel", "id", "parallel", "schoolYearId") SELECT "createdAt", "gradeLabel", "id", "parallel", "schoolYearId" FROM "Course";
DROP TABLE "Course";
ALTER TABLE "new_Course" RENAME TO "Course";
CREATE UNIQUE INDEX "Course_schoolYearId_gradeLabel_parallel_key" ON "Course"("schoolYearId", "gradeLabel", "parallel");
CREATE TABLE "new_SchoolYear" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "institutionName" TEXT NOT NULL DEFAULT '',
    "amieCode" TEXT NOT NULL DEFAULT '',
    "district" TEXT NOT NULL DEFAULT '',
    "principalName" TEXT NOT NULL DEFAULT '',
    "jornada" TEXT NOT NULL DEFAULT 'MATUTINA',
    CONSTRAINT "SchoolYear_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SchoolYear" ("createdAt", "id", "label", "teacherId") SELECT "createdAt", "id", "label", "teacherId" FROM "SchoolYear";
DROP TABLE "SchoolYear";
ALTER TABLE "new_SchoolYear" RENAME TO "SchoolYear";
CREATE UNIQUE INDEX "SchoolYear_teacherId_label_key" ON "SchoolYear"("teacherId", "label");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "StudentTrimesterRecord_studentId_trimesterId_key" ON "StudentTrimesterRecord"("studentId", "trimesterId");
