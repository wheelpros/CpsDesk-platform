import { useEffect } from "react";

/** Tells the page that a part of it holds unsaved changes, until they are saved or the part goes. */
export function useReportUnsaved(changed: boolean, report: (changed: boolean) => void) {
  useEffect(() => {
    report(changed);
    return () => report(false);
  }, [changed, report]);
}
