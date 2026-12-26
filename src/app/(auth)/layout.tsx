import { SampleSheet } from "@/components/report-sheet";
import { LetterToggle } from "@/components/preferences";
import { Mark, buttonClass } from "@/components/ui";
import { SAMPLE_REPORT } from "@/lib/sample-report";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh">
      <div className="flex min-w-0 flex-1 flex-col gap-8 px-4 py-6 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-2">
          <Mark />
          <LetterToggle className={`${buttonClass("secondary")} !px-3 text-sm sm:!px-4 sm:text-base`} />
        </div>
        <main className="my-auto flex w-full max-w-md flex-col gap-6 pb-10">{children}</main>
      </div>
      <section
        aria-label="Ejemplo de una libreta terminada"
        className="hidden flex-[1.3] items-center justify-center bg-fill p-10 lg:flex xl:p-16"
      >
        <SampleSheet report={SAMPLE_REPORT} trimester={SAMPLE_REPORT.trimesters[0]} />
      </section>
    </div>
  );
}
