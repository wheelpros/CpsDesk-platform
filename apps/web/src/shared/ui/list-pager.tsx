import { useTranslation } from "react-i18next";
import {
  Pagination,
  PaginationButton,
  PaginationContent,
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
 * "Showing 1–10 of 14" and the page buttons. Hidden when everything fits on one
 * page. On a phone the count sits centred under the centred buttons.
 */
export function ListPager({ page, pageSize, total, onPage, label }: ListPagerProps) {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-col-reverse items-center gap-3 border-t border-line px-4 py-3.5 text-center text-[13px] text-ink-muted tablet:flex-row tablet:flex-wrap tablet:justify-between tablet:px-6 tablet:text-start">
      <span>{t("shared.pager.showing", { from, to, total })}</span>
      <Pagination aria-label={label}>
        <PaginationContent className="justify-center">
          <PaginationItem>
            <PaginationPrevious disabled={page <= 1} onClick={() => onPage(page - 1)}>
              {t("shared.pager.previous")}
            </PaginationPrevious>
          </PaginationItem>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <PaginationItem key={n}>
              <PaginationButton
                isActive={n === page}
                aria-label={t("shared.pager.page", { page: n })}
                onClick={() => onPage(n)}
              >
                {n}
              </PaginationButton>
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
