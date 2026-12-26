import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { InviteStaffButton } from "./form/invite-staff-button";
import { staffPageQuery } from "./staff-api";
import { isFiltered, staffFiltersOf } from "./staff-search";
import { useStaffSearch } from "./use-staff-search";
import { StaffToolbar } from "./list/filters/staff-toolbar";
import { StaffList } from "./list/staff-list";

/** Everyone who works here: invite, change role, department and manager, deactivate. */
export function StaffSection() {
  const { t } = useTranslation();
  const { search, set, setPage, clear } = useStaffSearch();
  const staff = useQuery(staffPageQuery(search.page ?? 1, staffFiltersOf(search)));
  const { data } = staff;

  // The last person of the last page can leave it, or an old link can point past the end.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : undefined;
  const isPastEnd = Boolean(data && !staff.isPlaceholderData && data.page > lastPage!);
  useEffect(() => {
    if (isPastEnd) setPage(lastPage!, true);
  });

  return (
    <Card aria-labelledby="settings-staff">
      <CardHeader>
        <div>
          <CardTitle id="settings-staff">{t("settings.staff.peopleTitle")}</CardTitle>
          <CardDescription aria-live="polite">
            {data && !isPastEnd && t("settings.staff.people", { count: data.total })}
          </CardDescription>
        </div>
        <InviteStaffButton />
      </CardHeader>
      <StaffToolbar search={search} set={set} clear={clear} total={data?.total} />
      <div aria-busy={staff.isFetching}>
        {(staff.isPending || isPastEnd) && <LoadingRows />}
        {staff.isError && <LoadFailure error={staff.error} onRetry={() => void staff.refetch()} />}
        {data?.total === 0 && (
          <p className="px-6 py-7 text-center text-ink-muted">
            {t(isFiltered(search) ? "settings.staff.noMatch" : "settings.staff.empty")}
          </p>
        )}
        {data && data.items.length > 0 && <StaffList people={data.items} />}
      </div>
      {data && !isPastEnd && (
        <ListPager
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={(page) => setPage(page)}
          label={t("settings.staff.title")}
        />
      )}
    </Card>
  );
}
