"use client";
import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="space-y-4">
      {state.error && (
        <p className="rounded-xl border border-danger/50 bg-danger/10 p-3 text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="email" className="label">Correo</label>
        <input id="email" name="email" type="email" autoComplete="username" required autoFocus placeholder="tucorreo@gmail.com" className="input" />
      </div>
      <div>
        <label htmlFor="password" className="label">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Tu contraseña" className="input" />
      </div>
      <button type="submit" className="btn-gold w-full" disabled={pending}>{pending ? "Verificando…" : "Ingresar"}</button>
    </form>
  );
}
