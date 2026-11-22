const SUBDOMAIN_LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * The agency label of a request host: "acme" for "acme.cpsdesk.com:443"
 * when the base domain is "cpsdesk.com". Anything else (the bare base
 * domain, a deeper name, another domain, a malformed label) is null.
 */
export function agencySubdomainFromHost(
  host: string | undefined,
  baseDomain: string,
): string | null {
  if (!host) return null;
  const hostname = host.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  const suffix = `.${baseDomain.toLowerCase()}`;
  if (!hostname.endsWith(suffix)) return null;

  const label = hostname.slice(0, -suffix.length);
  return SUBDOMAIN_LABEL.test(label) ? label : null;
}
