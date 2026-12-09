import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { useBuilderContext } from "../builder-context";
import { CheckNote } from "./check-note";
import { fieldId } from "./checks";

interface FieldControl {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
  onFocus: () => void;
  onBlur: () => void;
}

interface CheckedFieldProps {
  /** The field's name among the checks. */
  name: string;
  children: (control: FieldControl) => ReactNode;
  className?: string;
}

/** A field with its live check: what it still needs, under it, once left unfinished. */
export function CheckedField({ name, children, className }: CheckedFieldProps) {
  const { errorOf, fieldHandlers } = useBuilderContext();
  const error = errorOf(name);
  const noteId = `${fieldId(name)}-note`;
  return (
    <div className={cn("min-w-0", className)}>
      {children({
        id: fieldId(name),
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? noteId : undefined,
        ...fieldHandlers(name),
      })}
      <CheckNote check={error} id={noteId} />
    </div>
  );
}
