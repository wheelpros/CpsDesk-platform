import { useTranslation } from "react-i18next";
import type { MyProfile } from "@cpsdesk/contracts";
import { useSignedInUser } from "@/features/auth/use-session";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { PhotoActions } from "./photo-actions";
import { usePhotoChange } from "./use-photo-change";

/** Who you are at a glance: photo, name, role and email, with the photo's actions at the end. */
export function ProfileHeader({ profile }: { profile: MyProfile }) {
  const photo = usePhotoChange();
  const shown = photo.preview ?? profile.photoUrl;
  const role = useRoleLabel(profile);
  return (
    <Card
      aria-labelledby="profile-name"
      className="flex flex-wrap items-center gap-x-5 gap-y-4 px-4 py-5 tablet:px-6"
    >
      <Avatar className="size-18 text-2xl">
        {shown && <AvatarImage src={shown} alt="" />}
        <AvatarFallback>{initialOf(profile.name)}</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 basis-48 gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="profile-name" className="min-w-0 text-lg font-bold break-words">
            <bdi>{profile.name}</bdi>
          </h2>
          {role && <Badge size="sm">{role}</Badge>}
        </div>
        {profile.company && (
          <p className="text-sm text-ink">
            <bdi>{profile.company.name}</bdi>
          </p>
        )}
        <p className="text-start text-[13px] break-all text-ink-muted">
          <span dir="ltr">{profile.email}</span>
        </p>
      </div>
      <PhotoActions photo={photo} hasPhoto={Boolean(profile.photoUrl)} />
    </Card>
  );
}

/** "Director", "Owner" or "Client". */
function useRoleLabel({ company }: MyProfile): string {
  const { t } = useTranslation();
  const { role } = useSignedInUser();
  if (company) return t(company.isOwner ? "clientProfile.people.owner" : "shell.client");
  return role ? t(`roles.${role}`, { defaultValue: "" }) : "";
}
