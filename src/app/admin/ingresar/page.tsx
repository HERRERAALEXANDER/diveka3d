import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Ingresar al panel", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="card w-full max-w-sm p-8">
        <p className="eyebrow">DIVEKA · Panel privado</p>
        <h1 className="font-display mt-2 mb-6 text-3xl">Ingresar</h1>
        <LoginForm />
        {env.backend === "local" && (
          <p className="hint mt-6">Modo local: el correo y la contraseña se crearon con <code>npm run setup:local</code>.</p>
        )}
      </div>
    </div>
  );
}
