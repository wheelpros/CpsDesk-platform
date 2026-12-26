import type { HeldItem, StaffHoldings } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";

type Area = StaffHoldings["areas"][number];

interface HeldAreasProps {
  areas: readonly Area[];
  /** Someone was chosen to take over, so each item says whether it moves. */
  handedOver: boolean;
  loading: boolean;
}

function movingLabel({ moving, count }: Area, t: TFunction) {
  if (moving === count) return t("settings.staffChanges.handOver.allMove");
  if (moving === 0) return t("settings.staffChanges.handOver.noneMove");
  return t("settings.staffChanges.handOver.someMove", { moving, count });
}

/** Client teams, projects, reviews and meetings: how many, the first few by name. */
export function HeldAreas({ areas, handedOver, loading }: HeldAreasProps) {
  const { t } = useTranslation();
  return (
    <section aria-busy={loading} className="grid gap-3 rounded-xl border border-line p-3.5">
      <h3 className="text-[13px] font-bold">{t("settings.staffChanges.handOver.title")}</h3>
      {areas.map((held) => (
        <div key={held.area} className="grid gap-1 text-[13px]">
          <h4 className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-semibold">
              {t(`settings.staffChanges.handOver.${held.area}`, { count: held.count })}
            </span>
            {handedOver && <span className="text-xs text-ink-muted">{movingLabel(held, t)}</span>}
          </h4>
          <ul className="grid gap-1 text-ink-muted">
            {held.items.map((item) => (
              <HeldRow key={item.id} item={item} handedOver={handedOver} />
            ))}
            {held.count > held.items.length && (
              <li>
                {t("settings.staffChanges.handOver.more", {
                  count: held.count - held.items.length,
                })}
              </li>
            )}
          </ul>
        </div>
      ))}
    </section>
  );
}

function HeldRow({ item, handedOver }: { item: HeldItem; handedOver: boolean }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <bdi className="wrap-anywhere">{item.title}</bdi>
      {item.at && <span className="text-xs">{formatDate(item.at)}</span>}
      {handedOver && !item.moves && (
        <Badge variant="neutral" size="sm">
          {t("settings.staffChanges.handOver.stays")}
        </Badge>
      )}
      {handedOver && item.moves && item.clashes && (
        <Badge variant="warn" size="sm">
          {t("settings.staffChanges.handOver.clashes")}
        </Badge>
      )}
    </li>
  );
}
