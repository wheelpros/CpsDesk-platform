import type { ComponentProps } from "react";
import { Button } from "../button";
import { spokenLabel, type PopupAction } from "./popup-action";

interface ActionButtonProps extends Pick<ComponentProps<typeof Button>, "variant" | "className"> {
  action: PopupAction;
  /** Shows the short name, still spoken in full. */
  short?: boolean;
  withIcon?: boolean;
}

/** A labelled button for one action, or a link when it downloads a file. */
export function ActionButton({ action, short, withIcon = true, ...look }: ActionButtonProps) {
  const { icon: Icon, label, shortLabel, href, pending } = action;
  const content = (
    <>
      {withIcon && <Icon aria-hidden />}
      {short ? (shortLabel ?? label) : label}
    </>
  );
  const spoken = short ? spokenLabel(action) : undefined;
  if (href) {
    return (
      <Button asChild {...look}>
        <a href={href} download aria-label={spoken}>
          {content}
        </a>
      </Button>
    );
  }
  return (
    <Button
      aria-label={spoken}
      disabled={pending}
      aria-busy={pending}
      onClick={action.onSelect}
      {...look}
    >
      {content}
    </Button>
  );
}
