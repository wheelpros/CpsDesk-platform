import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

/*
 * shadcn/ui Tabs, restyled as the original portal's tab track: a tinted
 * track with the chosen tab raised on a white chip. Radix reads the page
 * direction, so the arrow keys follow the reading order in Arabic.
 */

export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn("inline-flex items-center gap-1 rounded-control bg-tab-track p-1", className)}
      {...props}
    />
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "inline-flex h-8 items-center justify-center gap-2 rounded-lg px-3 text-[13px] font-bold whitespace-nowrap text-tab-ink outline-none transition-colors",
        "hover:text-ink focus-visible:ring-3 focus-visible:ring-focus/30",
        "data-[state=active]:bg-surface data-[state=active]:text-ink data-[state=active]:shadow-tab",
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("outline-none", className)}
      {...props}
    />
  );
}
