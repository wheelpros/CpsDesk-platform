import * as SheetPrimitive from "@radix-ui/react-dialog";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

/*
 * shadcn/ui Sheet, restyled with the app's tokens. Sides are logical: "start"
 * is the reading side, so the panel slides in from the right in Arabic. The
 * slide and the scrim's fade are keyframes in styles/motion.css, which Radix waits
 * for before it unmounts.
 */

export const Sheet = SheetPrimitive.Root;
export const SheetTitle = SheetPrimitive.Title;

function SheetOverlay({ className, ...props }: ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      className={cn("sheet-overlay fixed inset-0 z-40 bg-scrim", className)}
      {...props}
    />
  );
}

interface SheetContentProps extends ComponentProps<typeof SheetPrimitive.Content> {
  side?: "start" | "end";
}

export function SheetContent({ className, side = "start", children, ...props }: SheetContentProps) {
  return (
    <SheetPrimitive.Portal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-side={side}
        className={cn(
          "sheet-content fixed inset-y-0 z-50 flex flex-col bg-surface shadow-dialog outline-none",
          side === "start" ? "start-0" : "end-0",
          className,
        )}
        {...props}
      >
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}
