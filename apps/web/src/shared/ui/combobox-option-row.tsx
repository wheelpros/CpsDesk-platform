import { Avatar, AvatarFallback, initialOf } from "./avatar";
import type { ComboboxOption } from "./combobox";

/** One choice: its icon or initial, the label with a hint, and a second line. */
export function ComboboxOptionRow({ option }: { option: ComboboxOption }) {
  const Icon = option.icon;
  return (
    <>
      {Icon ? (
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-field text-ink-muted">
          <Icon className="size-4" aria-hidden />
        </span>
      ) : (
        <Avatar className="size-7 text-xs" aria-hidden>
          <AvatarFallback>{initialOf(option.label)}</AvatarFallback>
        </Avatar>
      )}
      <span className="grid min-w-0">
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className="truncate text-start font-bold">
            <bdi>{option.label}</bdi>
          </span>
          {option.hint && <span className="shrink-0 text-xs text-ink-muted">{option.hint}</span>}
        </span>
        {option.description && (
          <span className="truncate text-start text-xs text-ink-muted">
            <span dir="ltr">{option.description}</span>
          </span>
        )}
      </span>
    </>
  );
}
