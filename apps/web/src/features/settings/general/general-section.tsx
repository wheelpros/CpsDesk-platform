import { CompanyCard } from "./company/company-card";
import { TimeZoneCard } from "./time-zone/time-zone-card";

/** The company's name, contacts and language, and the zone its day follows. */
export function GeneralSection() {
  return (
    <div className="grid gap-6">
      <CompanyCard />
      <TimeZoneCard />
    </div>
  );
}
