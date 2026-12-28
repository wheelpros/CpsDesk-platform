import { BriefcaseBusiness, Building2, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MyProfile } from "@cpsdesk/contracts";
import { useSignedInUser } from "@/features/auth/use-session";
import { useSampleRole } from "@/features/demo/accounts/use-sample-role";
import { Badge } from "@/shared/ui/badge";
import type { ImageDraft } from "@/shared/ui/image-field/use-image-draft";
import { IdentityCard, IdentityFact } from "@/shared/ui/settings/identity-card";

interface ProfileIdentityProps {
  profile: MyProfile;
  image: ImageDraft;
  isPending: boolean;
}

/** Who you are at a glance: photo, name, role, company and email. */
export function ProfileIdentity({ profile, image, isPending }: ProfileIdentityProps) {
  const { t } = useTranslation();
  const role = useRoleLabel(profile);
  const name = useSampleRole() ?? profile.name;
  return (
    <IdentityCard
      name={name}
      image={image}
      kind="photo"
      imageLabels={{
        add: t("profile.photo.add"),
        change: t("profile.photo.change"),
        remove: t("profile.photo.remove"),
      }}
      isPending={isPending}
      badge={role && role !== name && <Badge size="sm">{role}</Badge>}
    >
      {profile.company && (
        <IdentityFact icon={<Building2 aria-hidden />}>
          <bdi>{profile.company.name}</bdi>
        </IdentityFact>
      )}
      {profile.company?.jobTitle && (
        <IdentityFact icon={<BriefcaseBusiness aria-hidden />}>
          <bdi>{profile.company.jobTitle}</bdi>
        </IdentityFact>
      )}
      <IdentityFact icon={<Mail aria-hidden />}>
        <span dir="ltr" className="break-all">
          {profile.email}
        </span>
      </IdentityFact>
    </IdentityCard>
  );
}

/** "Director", "Owner" or "Client". */
function useRoleLabel({ company }: MyProfile): string {
  const { t } = useTranslation();
  const { role } = useSignedInUser();
  if (company) return t(company.isOwner ? "clientProfile.people.owner" : "shell.client");
  return role ? t(`roles.${role}`, { defaultValue: "" }) : "";
}
