import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";

export { toast } from "sonner";

/*
 * shadcn/ui Sonner: the short "Saved." and "Invite sent." notes that replace
 * the original portal's alert() boxes. Toasts are announced politely to
 * screen readers. The caller passes the theme and reading direction.
 */
export function Toaster(props: ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      position="bottom-center"
      toastOptions={{
        classNames: {
          toast:
            "!rounded-control !border-line !bg-ink !text-surface !shadow-dialog !font-bold !text-[13px]",
          description: "!text-surface/80",
          error: "!bg-danger !text-on-solid",
        },
      }}
      {...props}
    />
  );
}
