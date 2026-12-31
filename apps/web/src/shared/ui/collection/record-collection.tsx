import type { CollectionView } from "@/shared/ui/view-switch";
import { RecordCard } from "./record-card";
import type { CollectionRecord } from "./collection-record";
import { RecordRow } from "./record-row";

interface RecordCollectionProps {
  records: readonly CollectionRecord[];
  view: CollectionView;
  label: string;
}

/** Files, contracts and the like as cards or rows, all drawn alike. */
export function RecordCollection({ records, view, label }: RecordCollectionProps) {
  return view === "grid" ? (
    <ul
      aria-label={label}
      className="grid grid-cols-2 gap-2.5 tablet:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] tablet:gap-3"
    >
      {records.map((record) => (
        <RecordCard key={record.id} record={record} />
      ))}
    </ul>
  ) : (
    <ul
      aria-label={label}
      className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface"
    >
      {records.map((record) => (
        <RecordRow key={record.id} record={record} />
      ))}
    </ul>
  );
}
