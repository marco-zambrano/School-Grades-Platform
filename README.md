# Libreta Docente — Gestión de calificaciones y libretas para escuelas

![Portada de Libreta Docente: el nombre sobre una tabla de notas](docs/portada.webp)

Aplicación web para docentes de educación básica que reemplaza el libro de Excel de calificaciones: registra notas por trimestre y materia, calcula promedios con las fórmulas oficiales, lleva asistencia y acompañamiento integral, **imprime las libretas** de cada estudiante y **exporta todo a Excel**.

Cada fórmula del motor de cálculo reproduce una celda del libro original y está probada con tests, de modo que los resultados se pueden auditar contra la hoja de cálculo del docente.

## Vista previa

![Inicio con lo que falta y el estado del curso](screenshots/curso.png)

| Libreta de una materia | Informe imprimible por estudiante |
| --- | --- |
| ![Registro de notas](screenshots/libreta-materia.png) | ![Informe de calificaciones](screenshots/informe.png) |

> Capturas con datos de demostración.

## Funcionalidades

- **Cuentas de docente** con registro e inicio de sesión (Auth.js + contraseñas con bcrypt). Cada docente solo ve sus propios datos.
- **Inicio que dice qué sigue:** cuántas notas faltan, en qué materia, y qué estudiantes necesitan apoyo.
- **Dos formas de poner notas:** una por una, o en una lista como la de Excel que se llena con Enter y las flechas y acepta notas copiadas de Excel. Se recuerda la que prefiera cada docente.
- **Notas pensadas para escribir rápido:** teclado de números en pantalla o del computador, promedio al instante, corrección de la coma olvidada (85 → 8,5), deshacer, guardado automático y aviso si falla la conexión.
- **Años lectivos** con el encabezado institucional de los reportes (institución, código AMIE, distrito, director y jornada).
- **Cursos y nóminas:** grado y paralelo, estudiantes uno por uno o pegando la lista completa.
- **Dos subniveles con su propia fórmula:**
  - *Básica elemental* (2.º a 4.º): promedio simple de todos los insumos, informado con letras (A+ a E-).
  - *Básica media* (5.º a 7.º): aportes al 70 % y evaluación al 30 %, informado con números.
- **7 materias × 3 trimestres** con actividades individuales y grupales editables, proyecto, evaluación sumativa y refuerzo académico (evaluación de mejora, calificación de refuerzo y supletoria).
- **Validaciones:** notas de 0 a 10, mínimo de aportes por materia y avisos cuando faltan.
- **Registro del trimestre:** asistencia (faltas justificadas, injustificadas y atrasos), acompañamiento integral con habilidades socioemocionales, asignaturas cualitativas y observaciones.
- **Informes por estudiante** (por trimestre e informe anual) listos para imprimir o guardar en PDF, uno por uno o todo el curso.
- **Exportación a Excel** del curso completo.
- **Fácil de leer:** letra grande con opción de agrandarla, tema claro y oscuro, y diseño para celular.

## Stack

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions) + React 19 |
| Lenguaje | TypeScript |
| Base de datos | SQLite con Prisma 6 (migrable a una base gestionada) |
| Autenticación | Auth.js (NextAuth v5) + bcryptjs |
| Estilos | Tailwind CSS 4 |
| Exportación | ExcelJS |
| Tests | Test runner de Node sobre las reglas de calificación |

## Puesta en marcha

Requiere [Bun](https://bun.sh) y Node.js 20.9 o superior.

```bash
cp .env.example .env
bun install
bun run prisma:generate
bun run db:migrate
bun run dev
```

Abre `http://localhost:3000`, crea una cuenta y luego un curso. SQLite guarda los datos en `prisma/dev.db`, que está en `.gitignore`.

### Comandos

```bash
bun run dev          # servidor de desarrollo
bun run lint         # ESLint y reglas de Next.js
bun run test         # pruebas de las reglas de calificación
bun run build        # compilación de producción
bun run db:demo      # crea la cuenta demo que muestra el login en desarrollo
bun run db:deploy    # aplica las migraciones existentes (producción)
```

### Producción

Define `DATABASE_URL` en un almacenamiento persistente y un `AUTH_SECRET` aleatorio (por ejemplo, `openssl rand -base64 32`). SQLite sirve para una instalación individual con disco persistente; para varias instancias usa una base de datos gestionada.

## Estructura

```
src/
├── app/            # rutas: autenticación, cursos, libretas, reportes y exportación
├── components/     # formularios, tabla de notas, teclado de notas, informe imprimible
└── lib/
    ├── grades.ts   # motor de cálculo (cada función cita la celda de Excel que reproduce)
    ├── subjects.ts # materias, trimestres, tipos de actividad y escalas
    ├── overview.ts # lo que falta y los promedios de cada materia
    ├── reports.ts  # armado de los informes
    └── queries.ts  # consultas a la base de datos
prisma/             # esquema y migraciones
```
