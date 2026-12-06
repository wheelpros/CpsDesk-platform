import type { LinkOption } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Hash } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { Combobox } from "@/shared/ui/combobox";
import { linkOptionsQuery } from "../messages-queries";
import { LINK_ICONS } from "./link-icons";
import { linkKey } from "./linked-in";

/** The # button: finds a project, phase, post or form to put on the message. */
export function LinkPicker({ onPick }: { onPick: (option: LinkOption) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const search = useDebouncedValue(typed.trim());
  const options = useQuery({ ...linkOptionsQuery(search), enabled: open });
  const items = options.data?.items ?? [];
  return (
    <Combobox
      triggerIcon={Hash}
      placeholder={t("messages.links.add")}
      label={t("messages.links.add")}
      searchPlaceholder={t("messages.links.search")}
      emptyText={t(options.isFetching ? "loading" : "messages.links.none")}
      options={items.map((item) => ({
        value: linkKey(item),
        label: item.title,
        hint: t(`messages.links.types.${item.type}`),
        icon: LINK_ICONS[item.type],
      }))}
      remoteSearch={{ value: typed, onChange: setTyped }}
      onOpenChange={setOpen}
      onSelect={(picked) => {
        const item = items.find((option) => linkKey(option) === picked.value);
        if (item) onPick(item);
      }}
    />
  );
}
