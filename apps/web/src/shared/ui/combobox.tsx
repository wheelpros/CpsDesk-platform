import { ChevronDown, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "./button";
import { ComboboxOptionRow } from "./combobox-option-row";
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
  /** Drawn instead of the label's initial, for records rather than people. */
  icon?: LucideIcon;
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
  /** A small icon button instead of the select-like trigger, named by `label`. */
  triggerIcon?: LucideIcon;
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
  triggerIcon: TriggerIcon,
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
          variant={TriggerIcon ? "ghost" : "secondary"}
          size={TriggerIcon ? "icon" : "md"}
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          aria-required={required || undefined}
          title={TriggerIcon ? label : undefined}
          disabled={disabled}
          className={cn(
            !TriggerIcon && "w-full justify-between font-normal text-ink-muted",
            className,
          )}
        >
          {TriggerIcon ? (
            <TriggerIcon aria-hidden />
          ) : (
            <>
              <span className="truncate">{placeholder}</span>
              <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden />
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={TriggerIcon ? "start" : undefined}
        className={cn("p-0", TriggerIcon ? "w-80" : "w-(--radix-popover-trigger-width) min-w-64")}
      >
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
                  <ComboboxOptionRow option={option} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
