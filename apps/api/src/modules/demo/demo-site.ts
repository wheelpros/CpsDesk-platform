import type { AgencyRow } from "@cpsdesk/db";
import type { AppConfig } from "../../config";

/** The site's own demo, whose Director gives visitors their links. Never one of the visitors' copies. */
export const isMainDemo = (config: AppConfig, agency: Pick<AgencyRow, "subdomain">): boolean =>
  config.DEMO_LINKS && agency.subdomain === config.DEMO_SUBDOMAIN;

/** The agency's data may be a visitor's copy, so its limits have to be looked up. */
export const mayBeCopy = (config: AppConfig, agency: Pick<AgencyRow, "subdomain">): boolean =>
  config.DEMO_LINKS && agency.subdomain !== config.DEMO_SUBDOMAIN;
