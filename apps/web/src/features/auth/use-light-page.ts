import { useLayoutEffect } from "react";

/**
 * Keeps the page light while it is shown, whatever the device prefers: the
 * Log In / Register page is the original portal's light page, slideshow and
 * all. The class sits on <html> so the overscroll area matches too.
 */
export function useLightPage() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add("theme-light");
    return () => root.classList.remove("theme-light");
  }, []);
}
