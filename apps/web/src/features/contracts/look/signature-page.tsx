import type { ContractSide } from "@cpsdesk/contracts";

interface SignaturePageProps {
  signedBy: readonly ContractSide[];
}

/** One drawn signature, to put at the start of each line. */
const INK = "c4-9 8-9 7-2s6 3 8-3 6 5 9 1 5-1 8-2";
const LINES: readonly { side: ContractSide; x: number }[] = [
  { side: "agency", x: 22 },
  { side: "client", x: 70 },
];

/** A contract's picture is its last page: it shows which sides have signed. Decorative. */
export function SignaturePage({ signedBy }: SignaturePageProps) {
  return (
    <span className="block size-full bg-brand-soft rtl:-scale-x-100">
      <svg
        viewBox="0 0 130 100"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
        className="size-full"
      >
        <rect
          x="12"
          y="10"
          width="106"
          height="110"
          rx="5"
          className="fill-surface stroke-field-line"
        />
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M22 22h46" strokeWidth="4" className="stroke-ink" />
          <path d="M22 33h84M22 41h84M22 49h58" strokeWidth="3" className="stroke-field-line" />
          {LINES.map(({ side, x }) =>
            signedBy.includes(side) ? (
              <g key={side} className="stroke-ink">
                <path d={`M${x} 78h38`} strokeWidth="1.5" />
                <path d={`M${x + 3} 73${INK}`} strokeWidth="2" />
              </g>
            ) : (
              <path
                key={side}
                d={`M${x} 78h38`}
                strokeWidth="1.5"
                strokeDasharray="3 3"
                className="stroke-ink-faint"
              />
            ),
          )}
        </g>
      </svg>
    </span>
  );
}
