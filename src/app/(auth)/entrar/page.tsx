import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { LoginForm } from "@/components/auth-forms";
import { AuthTabs } from "@/components/auth-tabs";

export default async function LoginPage() {
  await connection();
  if (await auth()) redirect("/");
  return (
    <>
      <h1 className="text-3xl tracking-tight sm:text-[2.45rem]">Entre a su libreta</h1>
      <AuthTabs active="/entrar" />
      <LoginForm />
    </>
  );
}
