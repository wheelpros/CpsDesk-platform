import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { DesktopToolbar } from "./desktop-toolbar";
import { PhoneToolbar } from "./phone-toolbar";
import type { ContentToolbarProps } from "./toolbar-props";

/**
 * The same bar as Files: a big search, then the drop-downs and the view on
 * desktop; on a phone one line of search, the filter icon and the view.
 */
export function ContentToolbar(props: ContentToolbarProps) {
  const isPhone = useIsPhone();
  return isPhone ? <PhoneToolbar {...props} /> : <DesktopToolbar {...props} />;
}
