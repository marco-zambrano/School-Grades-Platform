"use client";

import { useActionState, useState } from "react";
import { loginTeacher, registerTeacher, type ActionState } from "@/app/actions";
import { DEMO_ACCOUNT } from "@/lib/demo";
import { Button, Field, FormError, Panel } from "./ui";

function PasswordField({
  label,
  ...props
}: React.ComponentProps<"input"> & { label: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="mb-1.5 block font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          {...props}
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          required
          className="field min-w-0 flex-1"
        />
        <Button
          type="button"
          variant="secondary"
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? "Ocultar" : "Ver"}
        </Button>
      </div>
    </div>
  );
}

export function LoginForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_prev, formData) => (await loginTeacher(formData)) ?? {},
    {},
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Field
        label="Correo"
        name="email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <PasswordField
        label="Contraseña"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <FormError>{state.error}</FormError>
      <Button type="submit" large disabled={pending}>
        Entrar
      </Button>
      {process.env.NODE_ENV === "development" ? (
        <Panel className="flex flex-wrap items-center justify-between gap-3 !p-4">
          <div>
            <h2 className="text-base">Cuenta demo</h2>
            <p className="text-sm text-soft">
              {DEMO_ACCOUNT.email}
              <br />
              {DEMO_ACCOUNT.password}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setEmail(DEMO_ACCOUNT.email);
              setPassword(DEMO_ACCOUNT.password);
            }}
          >
            Rellenar
          </Button>
        </Panel>
      ) : null}
    </form>
  );
}

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_prev, formData) => (await registerTeacher(formData)) ?? {},
    {},
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Field label="Su nombre" name="name" required autoComplete="name" />
      <Field label="Correo" name="email" type="email" required autoComplete="email" />
      <PasswordField
        label="Contraseña (mínimo 6 caracteres)"
        autoComplete="new-password"
        minLength={6}
      />
      <FormError>{state.error}</FormError>
      <Button type="submit" large disabled={pending}>
        Crear mi cuenta
      </Button>
    </form>
  );
}
