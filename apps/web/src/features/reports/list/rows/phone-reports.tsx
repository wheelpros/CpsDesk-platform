import { PhoneReport } from "./phone-report";
import type { ReportRowsProps } from "./report-rows";

export function PhoneReports({ groups, withPeople = false }: ReportRowsProps) {
  return groups.map((group) => (
    <section key={group.id} aria-labelledby={group.title && `reports-${group.id}`}>
      {group.title && (
        <h3 id={`reports-${group.id}`} className="bg-canvas px-4 py-2.5 text-[13px] font-bold">
          {group.title}
        </h3>
      )}
      <ul className="divide-y divide-line">
        {group.reports.map((report) => (
          <PhoneReport key={report.id} report={report} withPeople={withPeople} />
        ))}
      </ul>
    </section>
  ));
}
