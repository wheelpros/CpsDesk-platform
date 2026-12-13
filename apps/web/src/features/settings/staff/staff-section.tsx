import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { InviteStaffButton } from "./form/invite-staff-button";
import { staffPageQuery, type StaffFilters } from "./staff-api";
import { StaffFilterBar } from "./list/staff-filter-bar";
import { StaffList } from "./list/staff-list";

/** Everyone who works here: invite, change role, department and manager, deactivate. */
export function StaffSection() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<StaffFilters>({});
  const [page, setPage] = useState(1);
  const staff = useQuery(staffPageQuery(page, filters));
  const filter = (next: StaffFilters) => {
    setFilters(next);
    setPage(1);
  };
  const filtered = Object.values(filters).some(Boolean);

  return (
    <Card aria-labelledby="settings-staff">
      <CardHeader>
        <div>
          <CardTitle id="settings-staff">{t("settings.staff.title")}</CardTitle>
          <CardDescription>{t("settings.staff.description")}</CardDescription>
        </div>
        <InviteStaffButton />
      </CardHeader>
      <StaffFilterBar filters={filters} onChange={filter} />
      <div aria-busy={staff.isFetching} aria-live="polite">
        {staff.isPending && <LoadingRows />}
        {staff.isError && <LoadFailure error={staff.error} />}
        {staff.data && staff.data.items.length === 0 && (
          <p className="px-6 py-7 text-center text-ink-muted">
            {t(filtered ? "settings.staff.noMatch" : "settings.staff.empty")}
          </p>
        )}
        {staff.data && staff.data.items.length > 0 && <StaffList people={staff.data.items} />}
      </div>
      {staff.data && (
        <ListPager
          page={staff.data.page}
          pageSize={staff.data.pageSize}
          total={staff.data.total}
          onPage={setPage}
          label={t("settings.staff.title")}
        />
      )}
    </Card>
  );
}
