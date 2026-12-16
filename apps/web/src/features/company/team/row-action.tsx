import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";

interface RowActionProps {
  label: string;
  icon: ReactNode;
  isDanger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** An icon button on a team row, named for the person it acts on. */
export function RowAction({ label, icon, isDanger, disabled, onClick }: RowActionProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("size-11", isDanger && "text-danger hover:bg-danger-soft")}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
    </Button>
  );
}
