import { useId, type ReactNode } from "react";

interface FormFieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: (field: { id: string; describedBy?: string; isInvalid: boolean }) => ReactNode;
}

/** Label, control and one message slot: an error replaces the hint instead of stacking. */
export function FormField({ label, error, hint, children }: FormFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {children({ id, describedBy: message ? messageId : undefined, isInvalid: Boolean(error) })}
      {message && (
        <p
          id={messageId}
          role={error ? "alert" : undefined}
          className={error ? "mt-1 text-sm text-danger" : "mt-1 text-sm text-ink-muted"}
        >
          {message}
        </p>
      )}
    </div>
  );
}
