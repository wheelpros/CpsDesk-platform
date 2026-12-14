import type { MyWorkItem } from "@cpsdesk/contracts";
import { useState } from "react";
import { taskKey } from "./kinds/task-details";

function pageOrder(items: readonly MyWorkItem[]) {
  return new Map(
    items.map((item, index) => [
      taskKey(item),
      {
        index,
        title: item.title,
        dueDate: item.dueDate,
        status: item.type === "content" ? null : item.myStatus,
      },
    ]),
  );
}

/** Keep page membership through content progress updates, not through other ordering changes. */
export function useMyTaskOrder(items: readonly MyWorkItem[]) {
  const [order, setOrder] = useState(() => pageOrder(items));
  const ordered: MyWorkItem[] = [];
  for (const item of items) {
    const slot = order.get(taskKey(item));
    if (
      !slot ||
      slot.title !== item.title ||
      slot.dueDate !== item.dueDate ||
      (item.type !== "content" && slot.status !== item.myStatus)
    ) {
      setOrder(pageOrder(items));
      return items;
    }
    ordered[slot.index] = item;
  }
  if (order.size !== items.length) {
    setOrder(pageOrder(items));
    return items;
  }
  return ordered;
}
