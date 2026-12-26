import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { RegisterForm } from "@/components/auth-forms";
import { AuthTabs } from "@/components/auth-tabs";

export default async function RegisterPage() {
  await connection();
  if (await auth()) redirect("/");
  return (
    <>
      <h1 className="text-3xl tracking-tight sm:text-[2.45rem]">Cree su cuenta</h1>
      <AuthTabs active="/registrarse" />
      <RegisterForm />
    </>
  );
}
