import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { areaPath, linePath, SPARK_HEIGHT, SPARK_WIDTH, sparkPoints } from "./chart-geometry";

interface SparklineProps {
  values: readonly number[];
  /** The latest point's dot, in its series colour. */
  dotClass: string;
  className?: string;
}

/**
 * Eight weeks in a muted line over a faint fill, with a dot on this week.
 * The line stretches to its box; the dot is drawn over it so it stays round.
 * Time runs with the reading direction: the line is mirrored in Arabic, and
 * the dot is placed from the inline start, which mirrors it too.
 */
export function Sparkline({ values, dotClass, className }: SparklineProps) {
  const { t, i18n } = useTranslation();
  const points = sparkPoints(values);
  const last = points.at(-1);
  const separator = i18n.language.startsWith("ar") ? "، " : ", ";
  return (
    <div
      role="img"
      aria-label={t("dashboard.kpi.trend", { values: values.join(separator) })}
      className={cn("relative h-8", className)}
    >
      <svg
        viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
        preserveAspectRatio="none"
        className="size-full overflow-visible rtl:-scale-x-100"
        aria-hidden
      >
        <path d={areaPath(points)} className="fill-ink-faint/10" />
        <path
          d={linePath(points)}
          fill="none"
          strokeWidth={1.75}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          strokeLinecap="round"
          className="stroke-ink-faint"
        />
      </svg>
      {last && (
        <span
          aria-hidden
          className={cn(
            "absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface rtl:translate-x-1/2",
            dotClass,
          )}
          style={{
            insetInlineStart: `${(last.x / SPARK_WIDTH) * 100}%`,
            top: `${(last.y / SPARK_HEIGHT) * 100}%`,
          }}
        />
      )}
    </div>
  );
}
