import type { ContractSide } from "@cpsdesk/contracts";

/** Where each signature starts. */
const PLACES = [13, 24];

/** The signature page for a row, where only how many signed can still be seen. Decorative. */
export function SmallSignaturePage({ signedBy }: { signedBy: readonly ContractSide[] }) {
  return (
    <span className="grid size-full place-items-center bg-brand-soft rtl:-scale-x-100">
      <svg viewBox="0 0 44 52" aria-hidden className="h-full" fill="none" strokeLinecap="round">
        <rect
          x="8"
          y="7"
          width="28"
          height="38"
          rx="3"
          className="fill-surface stroke-field-line"
        />
        <g className="stroke-ink-faint">
          <path d="M13 14h12M13 20h18M13 25h18" strokeWidth="2" />
          <path d="M13 38h7M24 38h7" strokeWidth="1.5" />
        </g>
        {PLACES.slice(0, signedBy.length).map((x) => (
          <path
            key={x}
            d={`M${x} 36c2-6 4-5 3-1s3 0 4-2`}
            strokeWidth="1.8"
            className="stroke-ink"
          />
        ))}
      </svg>
    </span>
  );
}
