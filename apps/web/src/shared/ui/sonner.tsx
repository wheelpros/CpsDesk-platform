import { CircleCheck, Info, OctagonX, TriangleAlert } from "lucide-react";
import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";

export { toast } from "sonner";

type ToasterProps = ComponentProps<typeof Sonner>;

const iconClass = "size-4 shrink-0";

const icons: ToasterProps["icons"] = {
  success: <CircleCheck className={iconClass} aria-hidden />,
  warning: <TriangleAlert className={iconClass} aria-hidden />,
  error: <OctagonX className={iconClass} aria-hidden />,
  info: <Info className={iconClass} aria-hidden />,
};

/*
 * Sonner's own stylesheet sets colours on [data-sonner-toast], so the token
 * classes need `!` to win.
 */
const classNames: NonNullable<ToasterProps["toastOptions"]>["classNames"] = {
  toast: "!rounded-control !border !border-line !bg-surface !text-ink !shadow-dialog !gap-2.5",
  title: "!text-[13px] !font-bold",
  description: "!text-ink-muted",
  icon: "!m-0",
  success: "!bg-success-soft !text-success !border-success/30",
  warning: "!bg-warn-soft !text-warn !border-warn/30",
  error: "!bg-danger-soft !text-danger !border-danger/30",
  info: "!bg-brand-soft !text-ink",
};

/** Top corner on the side the line ends: right in English, left in Arabic. */
function toastPosition(dir: ToasterProps["dir"]): ToasterProps["position"] {
  return dir === "rtl" ? "top-left" : "top-right";
}

/*
 * shadcn/ui Sonner: the short "Saved." and "Invite sent." notes that replace
 * the original portal's alert() boxes. Toasts are announced politely to
 * screen readers. The caller passes the theme and reading direction; the
 * position follows the direction unless the caller overrides it.
 */
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position={toastPosition(props.dir)}
      icons={icons}
      toastOptions={{ classNames }}
      {...props}
    />
  );
}
