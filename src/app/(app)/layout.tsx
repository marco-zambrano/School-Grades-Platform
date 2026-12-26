import { connection } from "next/server";
import { SideNav } from "@/components/side-nav";
import { listCourses } from "@/lib/queries";
import { requireTeacher } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await connection();
  const user = await requireTeacher();
  const courses = await listCourses(user.id);

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row print:block">
      <SideNav courses={courses} teacherName={user.name ?? ""} />
      {children}
    </div>
  );
}
