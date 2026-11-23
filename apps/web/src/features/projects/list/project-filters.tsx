import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { Input } from "@/shared/ui/input";
import { projectFormOptionsQuery } from "../projects-queries";

interface ProjectFiltersProps {
  typed: string;
  onSearch: (value: string) => void;
  client: string | null;
  onClient: (client: string | null) => void;
}

/** Search by project or client, and narrow the list to one client. */
export function ProjectFilters({ typed, onSearch, client, onClient }: ProjectFiltersProps) {
  const { t } = useTranslation();
  // The clients the viewer reaches: the same list the project form offers.
  const options = useQuery(projectFormOptionsQuery);
  const clients = options.data?.clients ?? [];
  const chosen = clients.find((c) => c.id === client);

  return (
    <div className="grid gap-3 border-b border-line px-4 py-3.5 tablet:grid-cols-[minmax(0,1fr)_17rem] tablet:px-6">
      <Input
        type="search"
        icon={Search}
        dir="auto"
        value={typed}
        onChange={(event) => onSearch(event.target.value)}
        placeholder={t("projects.search")}
        aria-label={t("projects.search")}
      />
      <div className="flex gap-2">
        <Combobox
          label={t("projects.filterClient")}
          placeholder={chosen?.name ?? t("projects.allClients")}
          searchPlaceholder={t("projects.searchClients")}
          emptyText={t("projects.noClients")}
          options={clients.map((c) => ({ value: c.id, label: c.name }))}
          onSelect={(option) => onClient(option.value)}
          className={chosen ? "text-ink" : undefined}
        />
        {chosen && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onClient(null)}
            aria-label={t("projects.clearClient")}
          >
            <X aria-hidden />
          </Button>
        )}
      </div>
    </div>
  );
}
