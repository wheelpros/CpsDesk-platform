import type { TeamFormDetail } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { QuestionSheet } from "../../forms/reader/question-sheet";
import { teamApi } from "../team-api";

export function TeamResults({ form }: { form: TeamFormDetail }) {
  const [page, setPage] = useState(1);
  const { t } = useTranslation();
  const { data, error, isPending } = useQuery({
    queryKey: ["team-forms", "results", form.id, page],
    queryFn: () => teamApi.results(form.id, page),
  });
  if (isPending) return <p role="status">{t("loading")}</p>;
  if (error) return <LoadFailure error={error} />;
  return (
    <section className="grid gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">
          {t("teamForms.results")} · {data.submitted} / {data.total}
        </h2>
        <Button asChild variant="secondary">
          <a href={`/api/team-forms/${form.id}/export`}>
            <Download aria-hidden />
            {t("teamForms.export")}
          </a>
        </Button>
      </header>
      <Card className="divide-y divide-line">
        {data.items.map((row) =>
          row.answers ? (
            <details key={row.userId}>
              <summary className="cursor-pointer p-4 font-bold hover:bg-nav-hover">
                <bdi>{row.name}</bdi> <Badge variant="success">{t("teamForms.answered")}</Badge>
              </summary>
              <div className="p-4">
                <QuestionSheet sections={form.sections} answers={row.answers} />
              </div>
            </details>
          ) : (
            <div key={row.userId} className="flex items-center justify-between gap-2 p-4">
              <bdi>{row.name}</bdi>
              <Badge>{t("teamForms.pending")}</Badge>
            </div>
          ),
        )}
      </Card>
      <ListPager {...data} onPage={setPage} label={t("teamForms.results")} />
    </section>
  );
}
