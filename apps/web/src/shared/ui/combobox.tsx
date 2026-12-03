import { ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Avatar, AvatarFallback, initialOf } from "./avatar";
import { Button } from "./button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export interface ComboboxOption {
  value: string;
  label: string;
  /** A second line, such as an email address. */
  description?: string;
  /** A word beside the label, such as the person's role. */
  hint?: string;
}

/** Hand these over when the list comes from the server as the person types. */
interface RemoteSearch {
  value: string;
  onChange: (value: string) => void;
}

interface ComboboxProps {
  options: readonly ComboboxOption[];
  /** The trigger's text while nothing is picked, such as "Add admin…". */
  placeholder: string;
  /**
   * The trigger's accessible name. A combobox doesn't take its name from its
   * text, so without one screen readers announce nothing. Defaults to the placeholder.
   */
  label?: string;
  searchPlaceholder: string;
  emptyText: string;
  onSelect: (option: ComboboxOption) => void;
  /** Filters on the server instead of in the list. */
  remoteSearch?: RemoteSearch;
  /** Called when the list opens or closes, so a remote list can load only when needed. */
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  id?: string;
  /** Ties the trigger to its field message and marks it when the choice is missing or wrong. */
  describedBy?: string;
  invalid?: boolean;
  required?: boolean;
  className?: string;
}

/**
 * shadcn/ui's combobox (Popover + Command): a select-like trigger that opens a
 * searchable list of people or accounts, each with its initial. Picking one
 * closes the list and hands the option back; the caller decides what follows.
 */
export function Combobox({
  options,
  placeholder,
  label = placeholder,
  searchPlaceholder,
  emptyText,
  onSelect,
  remoteSearch,
  onOpenChange,
  disabled,
  id,
  describedBy,
  invalid,
  required,
  className,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const changeOpen = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="secondary"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          aria-required={required || undefined}
          disabled={disabled}
          className={cn("w-full justify-between font-normal text-ink-muted", className)}
        >
          <span className="truncate">{placeholder}</span>
          <ChevronsUpDown className="opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        <Command shouldFilter={!remoteSearch}>
          <CommandInput
            value={remoteSearch?.value}
            onValueChange={remoteSearch?.onChange}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
          <CommandList label={label}>
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={
                    remoteSearch ? option.value : `${option.label} ${option.description ?? ""}`
                  }
                  onSelect={() => {
                    changeOpen(false);
                    onSelect(option);
                  }}
                >
                  <OptionRow option={option} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function OptionRow({ option }: { option: ComboboxOption }) {
  return (
    <>
      <Avatar className="size-7 text-xs" aria-hidden>
        <AvatarFallback>{initialOf(option.label)}</AvatarFallback>
      </Avatar>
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
