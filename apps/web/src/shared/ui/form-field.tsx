import { useId, type ReactNode } from "react";

/** How every field names itself: readable at a glance, above its control. */
export const FIELD_LABEL = "text-sm font-semibold text-ink";

interface FormFieldProps {
  label: string;
  labelHelp?: ReactNode;
  error?: string;
  /** Stays under the control: what someone needs while typing, or about the value already there. */
  hint?: ReactNode;
  /** Shown inside the empty control as its placeholder, and always read out with it. */
  help?: string;
  /** Sits on the label's row, at its end: the "Forgot password?" link. */
  aside?: ReactNode;
  children: (field: {
    id: string;
    describedBy?: string;
    isInvalid: boolean;
    placeholder?: string;
  }) => ReactNode;
}

/** Label, control and one message slot: an error replaces the hint instead of stacking. */
export function FormField({
  label,
  labelHelp,
  error,
  hint,
  help,
  aside,
  children,
}: FormFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const helpId = `${id}-help`;
  const message = error ?? hint;
  const describedBy = [help && helpId, message && messageId].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <div
        className={
          labelHelp
            ? "mb-2 flex items-center gap-1"
            : "mb-2 flex items-baseline justify-between gap-3"
        }
      >
        <label htmlFor={id} className={`block ${FIELD_LABEL}`}>
          {label}
        </label>
        {labelHelp}
        {aside}
      </div>
      {children({ id, describedBy, isInvalid: Boolean(error), placeholder: help })}
      {help && (
        <p id={helpId} hidden>
          {help}
        </p>
      )}
      {message && (
        <p
          id={messageId}
          role={error ? "alert" : undefined}
          className={error ? "mt-1.5 text-[13px] text-danger" : "mt-1.5 text-xs text-ink-muted"}
        >
          {message}
        </p>
      )}
    </div>
  );
}
