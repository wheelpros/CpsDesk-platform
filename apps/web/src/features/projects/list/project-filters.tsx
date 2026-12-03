import { projectBucketSchema, type ProjectBucket } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { FilterSelect } from "@/shared/ui/filter-select";
import { Input } from "@/shared/ui/input";
import { projectFormOptionsQuery } from "../projects-queries";

interface ProjectFiltersProps {
  typed: string;
  onSearch: (value: string) => void;
  status: ProjectBucket | null;
  onStatus: (status: ProjectBucket | null) => void;
  client: string | null;
  onClient: (client: string | null) => void;
}

/** Search by project or client, and narrow the list to one status or one client. */
export function ProjectFilters(props: ProjectFiltersProps) {
  const { typed, onSearch, status, onStatus, client, onClient } = props;
  const { t } = useTranslation();
  // The clients the viewer reaches: the same list the project form offers.
  const options = useQuery(projectFormOptionsQuery);
  const clients = options.data?.clients ?? [];
  const chosen = clients.find((c) => c.id === client);

  return (
    <div className="grid gap-3 border-b border-line px-4 py-3.5 tablet:grid-cols-[minmax(0,1fr)_auto] tablet:px-6">
      <Input
        type="search"
        icon={Search}
        dir="auto"
        value={typed}
        onChange={(event) => onSearch(event.target.value)}
        placeholder={t("projects.search")}
        aria-label={t("projects.search")}
      />
      <div className="flex items-center gap-2">
        <FilterSelect
          label={t("projects.filterStatus")}
          allLabel={t("projects.allStatuses")}
          options={projectBucketSchema.options.map((value) => ({
            value,
            label: t(`projects.bucket.${value}`),
          }))}
          value={status}
          onChange={onStatus}
        />
        <Combobox
          label={t("projects.filterClient")}
          placeholder={chosen?.name ?? t("projects.filterClient")}
          searchPlaceholder={t("projects.searchClients")}
          emptyText={t("projects.noClients")}
          options={[
            { value: "", label: t("projects.anyClient") },
            ...clients.map((c) => ({ value: c.id, label: c.name })),
          ]}
          onSelect={(option) => onClient(option.value || null)}
          className="min-w-0 flex-1 font-bold text-ink tablet:w-auto tablet:max-w-56 tablet:flex-none"
        />
      </div>
    </div>
  );
}
