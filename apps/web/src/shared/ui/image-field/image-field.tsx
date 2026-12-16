import { Camera, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/shared/lib/cn";
import { IMAGE_INPUT_ACCEPT } from "./image-file";
import type { ImageDraft } from "./use-image-draft";

interface ImageFieldProps {
  image: ImageDraft;
  /** A person's photo is round and fills its frame; a logo is square and shown whole. */
  kind: "photo" | "logo";
  labels: { add: string; change: string; remove: string };
  disabled?: boolean;
}

const FRAME = { photo: "rounded-full", logo: "rounded-3xl" } as const;
const FIT = { photo: "object-cover", logo: "object-contain" } as const;
const BADGE =
  "absolute -bottom-2.5 grid size-11 place-items-center rounded-full border-3 border-surface transition-colors disabled:opacity-60 [&_svg]:size-4.5";

/**
 * An image with its own controls on it: change at one lower corner, remove at
 * the other. With no image, the frame itself is the upload button.
 */
export function ImageField({ image, kind, labels, disabled }: ImageFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const justRemoved = useRef(false);
  const browse = () => input.current?.click();

  // Removing takes the pressed button away, so the keyboard moves on to the one that replaces it.
  useEffect(() => {
    if (justRemoved.current && !image.shown) addButton.current?.focus();
    justRemoved.current = false;
  }, [image.shown]);

  return (
    <div className="relative size-31 shrink-0" data-slot="image-field">
      <input
        ref={input}
        type="file"
        hidden
        accept={IMAGE_INPUT_ACCEPT}
        onChange={(event) => {
          image.pick(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
      {image.shown ? (
        <>
          <img
            src={image.shown}
            alt=""
            className={cn("size-full border border-line bg-field", FRAME[kind], FIT[kind])}
          />
          <button
            type="button"
            disabled={disabled}
            aria-label={labels.remove}
            title={labels.remove}
            onClick={() => {
              justRemoved.current = true;
              image.remove();
            }}
            className={cn(
              BADGE,
              "-start-2 bg-danger-soft text-danger hover:bg-danger hover:text-on-solid",
            )}
          >
            <Trash2 aria-hidden />
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-label={labels.change}
            title={labels.change}
            onClick={browse}
            className={cn(BADGE, "-end-2 bg-brand text-brand-ink hover:bg-brand-hover")}
          >
            <Camera aria-hidden />
          </button>
        </>
      ) : (
        <button
          ref={addButton}
          type="button"
          disabled={disabled}
          onClick={browse}
          className={cn(
            "flex size-full flex-col items-center justify-center gap-1.5 border border-dashed border-field-line bg-field px-3 text-center text-[13px] font-bold text-ink hover:border-brand hover:bg-brand-soft disabled:opacity-60",
            FRAME[kind],
          )}
        >
          <Camera className="size-6" aria-hidden />
          {labels.add}
        </button>
      )}
    </div>
  );
}
