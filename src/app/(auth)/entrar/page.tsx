import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { LoginForm } from "@/components/auth-forms";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function LoginPage() {
  await connection();
  if (await auth()) redirect("/");
  return (
    <div className="app-shell flex min-h-screen items-center justify-center p-4 sm:p-8">
      <div className="app-card animate-rise w-full max-w-md rounded-2xl p-6 sm:p-8">
        <div className="mb-8 flex items-center justify-between gap-4">
          <span className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="btn-primary grid size-8 place-items-center rounded-lg text-sm font-bold"
            >
              N
            </span>
            <span className="text-sm font-semibold tracking-tight">
              Libreta de notas
            </span>
          </span>
          <ThemeToggle />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Entrar</h1>
        <p className="text-muted mt-2 text-sm">
          Esta libreta es personal: solo verá sus cursos y sus estudiantes.
        </p>
        <div className="mt-6">
          <LoginForm />
        </div>
        <p className="text-muted mt-6 text-sm">
          ¿Aún no tiene cuenta?{" "}
          <Link
            href="/registrarse"
            className="text-accent font-semibold underline underline-offset-4"
          >
            Crear una
          </Link>
        </p>
      </div>
    </div>
  );
}
