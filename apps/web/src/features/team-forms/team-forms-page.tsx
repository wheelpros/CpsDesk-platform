import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ClipboardList, Plus, ChevronRight, Search } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { useFormatDate } from "@/shared/lib/time/dates";
import { TeamFormMenu } from "./manage/team-form-menu";
import { TeamBuilder } from "./send/team-builder";
import { TeamDetail } from "./team-detail";
import { teamApi } from "./team-api";

export function TeamFormsPage({ open }: { open?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const isPhone = useIsPhone();
  const [creating, setCreating] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const date = useFormatDate();
  const list = useQuery({
    queryKey: ["team-forms", "list", page, search],
    queryFn: () => teamApi.list(page, search),
    enabled: !open && !creating,
  });
  if (open) return <TeamDetail key={open} id={open} />;
  if (creating && can("team_forms.send"))
    return (
      <TeamBuilder
        onBack={() => setCreating(false)}
        onSent={(id) => {
          setCreating(false);
          setPage(1);
          setSearch("");
          void navigate({ to: "/forms", search: { team: true, open: id } });
        }}
      />
    );
  return (
    <section>
      <PageHeader
        title={t("teamForms.title")}
        description={t("teamForms.subtitle")}
        actions={
          can("team_forms.send") && (
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              {t("teamForms.new")}
            </Button>
          )
        }
      />
      <Input
        className="mb-4"
        type="search"
        dir="auto"
        icon={Search}
        aria-label={t("forms.search")}
        placeholder={t("forms.search")}
        maxLength={150}
        value={search}
        onChange={(e) => {
          setPage(1);
          setSearch(e.target.value);
        }}
      />
      {list.isPending && <p role="status">{t("loading")}</p>}
      {list.isError && <LoadFailure error={list.error} />}
      {list.data && (
        <>
          <Card>
            {!list.data.items.length && (
              <div className="grid justify-items-center gap-3 p-10 text-center text-ink-muted">
                <ClipboardList className="size-8" aria-hidden />
                {t("teamForms.empty")}
              </div>
            )}
            <ul className="divide-y divide-line">
              {list.data.items.map((form) => (
                <li key={form.id} className="flex items-center hover:bg-nav-hover">
                  <Link
                    to="/forms"
                    search={{ team: true, open: form.id }}
                    className="flex min-h-20 min-w-0 flex-1 items-center gap-3 p-4 tablet:px-6"
                  >
                    <span className="hidden size-11 shrink-0 place-items-center rounded-control bg-brand-soft tablet:grid">
                      <ClipboardList className="size-5" aria-hidden />
                    </span>
                    <span className="grid min-w-0 grow gap-1 wrap-anywhere">
                      <bdi className="font-bold">{form.title}</bdi>
                      <span className="text-sm text-ink-muted">
                        <bdi>{form.sender}</bdi> ·{" "}
                        {form.dueDate
                          ? t("teamForms.dueOn", { date: date(form.dueDate + "T12:00:00") })
                          : date(form.createdAt)}
                      </span>
                    </span>
                    <Badge
                      variant={form.canAnswer ? "warn" : form.answered ? "success" : "neutral"}
                    >
                      {t(
                        form.closed
                          ? "teamForms.closed"
                          : form.answered
                            ? "teamForms.answered"
                            : form.canAnswer
                              ? "teamForms.waiting"
                              : "teamForms.open",
                      )}
                    </Badge>
                    <ChevronRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden />
                  </Link>
                  {form.canManage && !isPhone && (
                    <div className="shrink-0 pe-3">
                      <TeamFormMenu form={form} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
          <ListPager {...list.data} onPage={setPage} label={t("forms.pager")} />
        </>
      )}
    </section>
  );
}
