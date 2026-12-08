import type { ComponentProps } from "react";
import { placeholderFor } from "@/shared/lib/bidi";
import { WithDictation } from "@/shared/dictation/with-dictation";
import { cn } from "@/shared/lib/cn";
import "../forms.css";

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

export function LineTextarea({ className, ref, style, ...props }: ComponentProps<"textarea">) {
  return (
    <WithDictation
      fieldRef={ref}
      enabled={!props.readOnly}
      disabled={props.disabled}
      style={style}
      micSpace="2.5rem"
      buttonClassName="top-0 start-0"
    >
      {(field) => (
        <textarea
          dir="auto"
          className={cn("line-field resize-none", className)}
          {...props}
          ref={field.ref}
          style={field.style}
          placeholder={placeholderFor("auto", props.placeholder)}
        />
      )}
    </WithDictation>
  );
}
