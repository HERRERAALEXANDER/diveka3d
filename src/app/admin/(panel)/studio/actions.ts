"use server";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { UserError } from "@/lib/services/common";
import { saveStudioLinks, STUDIO_TOOLS } from "@/lib/services/settings";

/** Guarda los 5 enlaces de DIVEKA Studio (solo direcciones https válidas). */
export async function saveStudioLinksAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const input: Record<string, string> = {};
  for (const t of STUDIO_TOOLS) input[t.key] = String(fd.get(t.key) ?? "");
  try {
    await saveStudioLinks(input, admin.email);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message, fields: e.field ? { [e.field]: e.message } : undefined };
    console.error("[studio] enlaces", e);
    return { message: "No se pudieron guardar los enlaces." };
  }
  revalidatePath("/admin/studio");
  return { ok: true, message: "Enlaces guardados." };
}
