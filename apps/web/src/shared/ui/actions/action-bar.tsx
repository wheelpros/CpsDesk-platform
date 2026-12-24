import { cn } from "@/shared/lib/cn";
import { ActionButton } from "./action-button";
import { spokenLabel, type PopupAction } from "./popup-action";

interface ActionBarProps {
  /** Every action, as an icon over its name. */
  actions: readonly PopupAction[];
  /** The buttons above the bar, for a pop-up that asks for an answer; the last is the main one. */
  decision?: readonly PopupAction[];
}

/** A phone pop-up's action panel, fixed under its content so nothing is hidden. */
export function ActionBar({ actions, decision = [] }: ActionBarProps) {
  if (actions.length === 0 && decision.length === 0) return null;
  return (
    <footer className="grid gap-1 border-t border-line pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {decision.length > 0 && (
        <div className="grid auto-cols-fr grid-flow-col gap-2 px-4.5 pt-1 pb-1.5">
          {decision.map((action, index) => (
            <ActionButton
              key={action.key}
              action={action}
              short
              withIcon={false}
              variant={index === decision.length - 1 ? "primary" : "secondary"}
              className="h-auto min-h-11.5 px-2 py-1.5 whitespace-normal"
            />
          ))}
        </div>
      )}
      {actions.length > 0 && (
        <div className="grid auto-cols-fr grid-flow-col gap-0.5 px-1.5">
          {actions.map((action) => (
            <BarItem key={action.key} action={action} />
          ))}
        </div>
      )}
    </footer>
  );
}

function BarItem({ action }: { action: PopupAction }) {
  const { icon: Icon, label, shortLabel, tone, href, pending, onSelect } = action;
  const look = cn(
    "grid min-h-13 min-w-0 content-start justify-items-center gap-1 rounded-control px-0.5 py-2 text-center text-xs leading-tight font-bold hover:bg-nav-hover disabled:opacity-60",
    tone === "danger" && "text-danger",
  );
  const content = (
    <>
      <Icon className="size-5" aria-hidden />
      <span className="max-w-full hyphens-auto [overflow-wrap:anywhere]">
        {shortLabel ?? label}
      </span>
    </>
  );
  const spoken = spokenLabel(action);
  return href ? (
    <a href={href} download aria-label={spoken} className={look}>
      {content}
    </a>
  ) : (
    <button
      type="button"
      disabled={pending}
      aria-label={spoken}
      className={look}
      onClick={onSelect}
    >
      {content}
    </button>
  );
}
