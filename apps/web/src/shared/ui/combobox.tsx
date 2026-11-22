import { Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import { buttonVariants } from "./button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "./command";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export interface ComboboxOption {
  value: string;
  label: string;
}

interface ComboboxProps {
  options: readonly ComboboxOption[];
  /** The trigger's text, such as "+ Add admin". */
  label: string;
  searchPlaceholder: string;
  emptyText: string;
  onSelect: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * shadcn/ui's combobox pattern (Popover + Command): a button that opens a
 * searchable list. Picking an option closes it and hands the value back.
 */
export function Combobox({
  options,
  label,
  searchPlaceholder,
  emptyText,
  onSelect,
  disabled,
  className,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        aria-haspopup="listbox"
        className={cn(buttonVariants({ variant: "soft", size: "sm" }), className)}
      >
        <Plus aria-hidden />
        {label}
      </PopoverTrigger>
      <PopoverContent className="p-0">
        <Command>
          <CommandInput placeholder={searchPlaceholder} aria-label={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={`${option.label} ${option.value}`}
                onSelect={() => {
                  setOpen(false);
                  onSelect(option.value);
                }}
              >
                <span dir="auto">{option.label}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
