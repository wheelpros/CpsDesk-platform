import { Check, ChevronDown, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Avatar, AvatarFallback, initialOf } from "./avatar";
import { Button } from "./button";
import type { ComboboxOption } from "./combobox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

interface MultiComboboxProps {
  options: readonly ComboboxOption[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  /** The trigger's text, such as "Add teammates…". */
  placeholder: string;
  /** The trigger's accessible name. */
  label: string;
  searchPlaceholder: string;
  emptyText: string;
  /** "Remove {{name}}", for each chip's button. */
  removeLabel: (name: string) => string;
  /** Chosen values that may not be taken off, such as someone already working on it. */
  disabled?: boolean;
  id?: string;
  describedBy?: string;
}

/**
 * The Combobox for picking several people: the list stays open while ticks
 * are added and removed, and the chosen ones sit as chips under the trigger.
 */
export function MultiCombobox({
  options,
  value,
  onChange,
  placeholder,
  label,
  searchPlaceholder,
  emptyText,
  removeLabel,
  disabled,
  id,
  describedBy,
}: MultiComboboxProps) {
  const [open, setOpen] = useState(false);
  const chosen = new Set(value);
  const toggle = (option: ComboboxOption) =>
    onChange(
      chosen.has(option.value) ? value.filter((v) => v !== option.value) : [...value, option.value],
    );
  const picked = value
    .map((v) => options.find((option) => option.value === v))
    .filter((option): option is ComboboxOption => Boolean(option));

  return (
    <div className="grid gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="secondary"
            role="combobox"
            aria-label={label}
            aria-expanded={open}
            aria-describedby={describedBy}
            disabled={disabled}
            className="w-full justify-between font-normal text-ink-muted"
          >
            <span className="truncate">{placeholder}</span>
            <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0">
          <Command>
            <CommandInput placeholder={searchPlaceholder} aria-label={searchPlaceholder} />
            <CommandList label={label} aria-multiselectable>
              <CommandEmpty>{emptyText}</CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={`${option.label} ${option.description ?? ""}`}
                    aria-selected={chosen.has(option.value)}
                    onSelect={() => toggle(option)}
                  >
                    <Avatar className="size-7 text-xs" aria-hidden>
                      <AvatarFallback>{initialOf(option.label)}</AvatarFallback>
                    </Avatar>
                    <span className="grid min-w-0 flex-1">
                      <span className="truncate text-start font-bold">
                        <bdi>{option.label}</bdi>
                      </span>
                      {option.description && (
                        <span className="truncate text-start text-xs text-ink-muted">
                          {option.description}
                        </span>
                      )}
                    </span>
                    <Check
                      aria-hidden
                      className={cn(
                        "size-4",
                        chosen.has(option.value) ? "opacity-100" : "opacity-0",
                      )}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {picked.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {picked.map((option) => (
            <li
              key={option.value}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft py-1.25 ps-3 pe-1.5 text-xs font-bold"
            >
              <bdi>{option.label}</bdi>
              <button
                type="button"
                disabled={disabled}
                onClick={() => toggle(option)}
                aria-label={removeLabel(option.label)}
                className="grid size-5 place-items-center rounded-full bg-surface text-ink hover:bg-nav-hover"
              >
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
