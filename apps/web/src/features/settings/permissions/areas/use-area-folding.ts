import type { PermissionArea } from "@cpsdesk/permissions";
import { useState } from "react";

/** Which areas are open. A search shows every match, so it opens them all while it lasts. */
export function useAreaFolding(areas: readonly PermissionArea[], searching: boolean) {
  const [open, setOpen] = useState<ReadonlySet<PermissionArea>>(new Set());
  const allOpen = areas.every((area) => open.has(area));
  return {
    isOpen: (area: PermissionArea) => searching || open.has(area),
    toggle: (area: PermissionArea) =>
      setOpen((current) => {
        const next = new Set(current);
        if (!next.delete(area)) next.add(area);
        return next;
      }),
    allOpen,
    toggleAll: () => setOpen(allOpen ? new Set() : new Set(areas)),
  };
}

export type AreaFolding = ReturnType<typeof useAreaFolding>;
