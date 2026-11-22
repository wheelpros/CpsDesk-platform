import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";
import { buttonVariants } from "./button";

/*
 * shadcn/ui Pagination with buttons instead of links: lists page in place.
 * Previous and Next point along the reading direction, so their chevrons
 * flip in Arabic.
 */

export function Pagination({ className, ...props }: ComponentProps<"nav">) {
  return <nav data-slot="pagination" className={cn("flex", className)} {...props} />;
}

export function PaginationContent({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      {...props}
    />
  );
}

export function PaginationItem(props: ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

type PaginationButtonProps = ComponentProps<"button"> & { isActive?: boolean };

export function PaginationButton({ className, isActive, ...props }: PaginationButtonProps) {
  return (
    <button
      type="button"
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-button"
      className={cn(
        buttonVariants({ variant: isActive ? "primary" : "secondary", size: "icon-sm" }),
        "min-w-8.5 px-2 tabular-nums",
        className,
      )}
      {...props}
    />
  );
}

export function PaginationPrevious({ children, className, ...props }: PaginationButtonProps) {
  return (
    <PaginationButton className={cn("w-auto gap-1 px-2.5", className)} {...props}>
      <ChevronLeft className="rtl:rotate-180" aria-hidden />
      <span>{children}</span>
    </PaginationButton>
  );
}

export function PaginationNext({ children, className, ...props }: PaginationButtonProps) {
  return (
    <PaginationButton className={cn("w-auto gap-1 px-2.5", className)} {...props}>
      <span>{children}</span>
      <ChevronRight className="rtl:rotate-180" aria-hidden />
    </PaginationButton>
  );
}
