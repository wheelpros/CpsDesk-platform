import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** A back button to the page this one sits under, with its label for screen readers. */
  back?: Pick<LinkProps, "to" | "params" | "search"> & { label: string };
  actions?: ReactNode;
  /** Such as taking the whole row on a phone. */
  actionsClassName?: string;
  className?: string;
}

/** A page's title row, as the original portal draws it: title and subtitle, actions at the end. */
export function PageHeader({
  title,
  description,
  back,
  actions,
  actionsClassName,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("mb-6 flex flex-wrap items-start justify-between gap-5", className)}>
      <div className="flex min-w-0 items-start gap-3.5">
        {back && (
          <Link
            to={back.to}
            params={back.params}
            search={back.search}
            aria-label={back.label}
            title={back.label}
            className="grid size-9.5 shrink-0 place-items-center rounded-[0.625rem] border border-line bg-surface text-ink hover:bg-nav-hover"
          >
            <ArrowLeft className="size-4.5 rtl:rotate-180" aria-hidden />
          </Link>
        )}
        <div className="min-w-0">
          <h1 className="text-[22px] font-extrabold text-balance tablet:text-[28px]">{title}</h1>
          {description && <p className="mt-1.5 text-ink-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className={cn("flex flex-wrap gap-2", actionsClassName)}>{actions}</div>}
    </header>
  );
}
