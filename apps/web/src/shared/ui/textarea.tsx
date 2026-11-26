import type { ComponentProps } from "react";
import { WithDictation } from "@/shared/dictation/with-dictation";
import { placeholderFor } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";

/* shadcn/ui Textarea, styled like Input, with a mic for voice typing. */

type TextareaProps = ComponentProps<"textarea"> & {
  /** Voice typing; on unless a box has a reason to go without. */
  dictation?: boolean;
};

export function Textarea({ className, ref, style, dictation = true, ...props }: TextareaProps) {
  return (
    <WithDictation
      fieldRef={ref}
      enabled={dictation && !props.readOnly}
      disabled={props.disabled}
      style={style}
      micSpace="2.75rem"
    >
      {(field) => (
        <textarea
          data-slot="textarea"
          className={cn(
            "min-h-24 w-full resize-y rounded-control border border-field-line bg-field px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:ring-3 focus:ring-brand/10 aria-invalid:border-danger read-only:bg-canvas disabled:opacity-60",
            className,
          )}
          {...props}
          ref={field.ref}
          style={field.style}
          placeholder={placeholderFor(props.dir, props.placeholder)}
        />
      )}
    </WithDictation>
  );
}
