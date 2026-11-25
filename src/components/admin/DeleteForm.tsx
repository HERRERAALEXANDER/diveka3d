"use client";
import { useActionState } from "react";
import { FormMessage, SubmitButton, type ActionState } from "./ui";

export function DeleteForm({
  id,
  action,
  label,
  confirm,
}: {
  id: string;
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  label: string;
  confirm: string;
}) {
  const [state, run] = useActionState<ActionState, FormData>(action, {});
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <SubmitButton className="btn-danger btn-sm" pendingText="Borrando…" confirm={confirm}>{label}</SubmitButton>
    </form>
  );
}
