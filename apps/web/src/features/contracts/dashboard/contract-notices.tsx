import { useCan, useSignedInUser } from "@/features/auth/use-session";
import { EndingNotice } from "./ending-notice";
import { ToSignNotice } from "./to-sign-notice";

/** On the dashboard: what to sign and, for the team, what ends soon. Side by side where they fit. */
export function ContractNotices() {
  const isClient = useSignedInUser().kind === "client";
  const opensDocuments = useCan()("pages.files");
  if (!isClient && !opensDocuments) return null;
  return (
    <div className="mb-5.5 flex flex-wrap gap-3 empty:hidden *:min-w-0 *:flex-1 *:basis-96">
      <ToSignNotice />
      {!isClient && <EndingNotice />}
    </div>
  );
}
