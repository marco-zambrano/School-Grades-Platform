import Link from "next/link";
import { connection } from "next/server";
import { logoutTeacher } from "@/app/actions";
import { auth } from "@/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await connection();
  const session = await auth();

  return (
    <div className="app-shell min-h-full">
      {session?.user ? (
        <header className="app-nav">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Link
              href="/"
              transitionTypes={["nav-back"]}
              className="group flex items-center gap-2.5"
            >
              <span
                aria-hidden="true"
                className="btn-primary grid size-8 place-items-center rounded-lg text-sm font-bold"
              >
                N
              </span>
              <span className="text-[0.95rem] font-semibold tracking-tight">
                Libreta de notas
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <span className="text-muted hidden text-sm sm:inline">
                {session.user.name}
              </span>
              <ThemeToggle />
              <form action={logoutTeacher}>
                <Button type="submit" variant="secondary" size="sm">
                  Salir
                </Button>
              </form>
            </div>
          </div>
        </header>
      ) : null}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">{children}</main>
    </div>
  );
}
