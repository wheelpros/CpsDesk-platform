import type { MyProfile } from "@cpsdesk/contracts";
import { DetailsCard } from "./account/details-card";
import { PasswordCard } from "./password/password-card";

/** What everyone has: their details, with the password beside them on a wide screen. */
export function PersonalSection({ profile }: { profile: MyProfile }) {
  return (
    <div className="grid items-start gap-4 wide:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] wide:gap-5.5">
      <DetailsCard profile={profile} />
      <PasswordCard />
    </div>
  );
}
