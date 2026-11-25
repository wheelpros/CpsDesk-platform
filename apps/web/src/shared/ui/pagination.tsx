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

/** Pages left out between two buttons. */
export function PaginationEllipsis() {
  return (
    <span data-slot="pagination-ellipsis" className="grid w-4.5 place-items-center" aria-hidden>
      …
    </span>
  );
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
        "h-11 min-w-11 px-2 tabular-nums tablet:h-8 tablet:min-w-8.5",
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
      <span className="max-tablet:sr-only">{children}</span>
    </PaginationButton>
  );
}

export function PaginationNext({ children, className, ...props }: PaginationButtonProps) {
  return (
    <PaginationButton className={cn("w-auto gap-1 px-2.5", className)} {...props}>
      <span className="max-tablet:sr-only">{children}</span>
      <ChevronRight className="rtl:rotate-180" aria-hidden />
    </PaginationButton>
  );
}
