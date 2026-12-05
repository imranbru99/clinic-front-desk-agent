"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/action-state";

export function ActionForm({
  action,
  children,
  className,
  submitLabel,
  pendingLabel = "Saving…",
  submitClassName = "btn btn-primary",
  confirmMessage,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children?: ReactNode;
  className?: string;
  submitLabel?: string;
  pendingLabel?: string;
  submitClassName?: string;
  confirmMessage?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      {state.error ? (
        <p role="alert" className="alert alert-danger">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p role="status" className="alert alert-ok">
          {state.ok}
        </p>
      ) : null}
      {children}
      {submitLabel ? (
        <button type="submit" className={submitClassName} disabled={pending}>
          {pending ? pendingLabel : submitLabel}
        </button>
      ) : null}
    </form>
  );
}

export function SubmitButton({
  label,
  pendingLabel = "Saving…",
  className = "btn btn-primary",
}: {
  label: string;
  pendingLabel?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}
