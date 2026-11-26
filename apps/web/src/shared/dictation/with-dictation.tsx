import type { CSSProperties, ReactNode, Ref, RefCallback } from "react";
import { DictationButton } from "./dictation-button";
import type { TextField } from "./dictation-session";
import { useDictation } from "./use-dictation";

interface WithDictationProps<T extends TextField> {
  fieldRef?: Ref<T>;
  /** False for read-only boxes and ones that opt out. */
  enabled: boolean;
  disabled?: boolean;
  style?: CSSProperties;
  /** Room the text keeps clear for the mic, measured from the box's edge. */
  micSpace: string;
  buttonClassName?: string;
  children: (field: { ref: RefCallback<T>; style?: CSSProperties }) => ReactNode;
}

/** Puts a mic at the start of a text box; renders the box alone where speech isn't available. */
export function WithDictation<T extends TextField>({
  fieldRef,
  enabled,
  disabled,
  style,
  micSpace,
  buttonClassName,
  children,
}: WithDictationProps<T>) {
  const dictation = useDictation(fieldRef);
  if (!enabled || !dictation.supported) return children({ ref: dictation.fieldRef, style });
  return (
    <div className="relative">
      {children({
        ref: dictation.fieldRef,
        style: { ...style, ...dictation.reserveMicSpace(micSpace) },
      })}
      <DictationButton
        recording={dictation.recording}
        disabled={disabled}
        onToggle={dictation.toggle}
        className={buttonClassName}
      />
    </div>
  );
}
