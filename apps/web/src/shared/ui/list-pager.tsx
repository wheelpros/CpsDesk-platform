import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { pageList } from "@/shared/lib/page-list";
import {
  Pagination,
  PaginationButton,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "./pagination";

interface ListPagerProps {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  /** Names the list, so two pagers on one page can be told apart. */
  label: string;
}

/**
 * "Showing 1–10 of 14" and the page buttons, long lists with gaps. Hidden when
 * everything fits on one page. On a phone the buttons stay on one line, with
 * the count centred under them.
 */
export function ListPager({ page, pageSize, total, onPage, label }: ListPagerProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-col-reverse items-center gap-3 border-t border-line px-4 py-3.5 text-center text-[13px] text-ink-muted tablet:flex-row tablet:flex-wrap tablet:justify-between tablet:px-6 tablet:text-start">
      <span>{t("shared.pager.showing", { from, to, total })}</span>
      <Pagination aria-label={label} className="w-full tablet:w-auto">
        <PaginationContent className="w-full flex-nowrap justify-center">
          <PaginationItem>
            <PaginationPrevious disabled={page <= 1} onClick={() => onPage(page - 1)}>
              {t("shared.pager.previous")}
            </PaginationPrevious>
          </PaginationItem>
          {pageList(page, pages, isPhone ? 0 : 1).map((slot, i) => (
            <PaginationItem key={slot === "gap" ? `gap-${i}` : slot}>
              {slot === "gap" ? (
                <PaginationEllipsis />
              ) : (
                <PaginationButton
                  isActive={slot === page}
                  aria-label={t("shared.pager.page", { page: slot })}
                  onClick={() => onPage(slot)}
                >
                  {slot}
                </PaginationButton>
              )}
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext disabled={page >= pages} onClick={() => onPage(page + 1)}>
              {t("shared.pager.next")}
            </PaginationNext>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
