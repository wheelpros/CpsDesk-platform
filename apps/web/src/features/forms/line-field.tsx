import type { ComponentProps } from "react";
import { placeholderFor } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";
import "./forms.css";

/* Text fields drawn as a line that fills when focused; see forms.css. */

export function LineInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      dir="auto"
      className={cn("line-field", className)}
      {...props}
      placeholder={placeholderFor("auto", props.placeholder)}
    />
  );
}

export function LineTextarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      dir="auto"
      className={cn("line-field resize-none", className)}
      {...props}
      placeholder={placeholderFor("auto", props.placeholder)}
    />
  );
}
