import { requireHttps } from "../../http/public-https";

/** Only rewrite recognized share paths on exact provider hosts. */
export function directImageUrl(link: string) {
  const url = new URL(link);
  requireHttps(url);
  url.hash = "";
  if (url.hostname === "drive.google.com") {
    const file = /^\/file\/d\/([\w-]+)(?:\/|$)/.exec(url.pathname);
    const id = file?.[1] ?? (url.pathname === "/open" ? url.searchParams.get("id") : null);
    if (id && /^[\w-]+$/.test(id)) {
      const key = url.searchParams.get("resourcekey");
      url.pathname = "/uc";
      url.search = new URLSearchParams({ export: "download", id }).toString();
      if (key) url.searchParams.set("resourcekey", key);
    }
  }
  if (
    ["www.dropbox.com", "dropbox.com"].includes(url.hostname) &&
    /^\/(?:s|scl\/fi)\//.test(url.pathname)
  ) {
    url.searchParams.delete("dl");
    url.searchParams.set("raw", "1");
  }
  return url;
}
