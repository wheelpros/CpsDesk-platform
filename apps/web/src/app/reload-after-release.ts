/** Vite sends this when a part of the app that loads on demand can't be fetched. */
const PART_MISSING = "vite:preloadError";

/**
 * A release replaces the app's files, so a tab opened before it can ask for one
 * that is gone. The tab then reloads, which moves it to the new release.
 */
export function reloadAfterRelease() {
  window.addEventListener(PART_MISSING, () => void reloadIfOutdated());
}

/** Offline, or on the newest release already, reloading wouldn't help: the page's own error stays. */
export async function reloadIfOutdated() {
  if (await isOutdated()) window.location.reload();
}

/** Whether the site's page now starts from another file than this tab did. */
async function isOutdated(): Promise<boolean> {
  const entry = document.querySelector<HTMLScriptElement>("script[type=module][src]");
  const page = await fetch("/", { cache: "no-cache" }).catch(() => null);
  if (!entry || !page?.ok) return false;
  return !(await page.text()).includes(new URL(entry.src).pathname);
}
