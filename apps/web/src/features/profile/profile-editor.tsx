import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import type { MyProfile } from "@cpsdesk/contracts";
import { useSampleRole } from "@/features/demo/accounts/use-sample-role";
import { useAgency } from "@/shared/agency/agency-context";
import { Card } from "@/shared/ui/card";
import { useImageDraft } from "@/shared/ui/image-field/use-image-draft";
import { UnsavedBar } from "@/shared/ui/settings/unsaved-bar";
import { useSaveDraft } from "@/shared/ui/settings/use-save-draft";
import { ContactForm } from "./details/contact-form";
import { contactForm, contactValues, type ContactValues } from "./details/contact-values";
import { DevicesGroup } from "./devices/devices-group";
import { profileApi, PROFILE } from "./profile-api";
import { ProfileIdentity } from "./profile-identity";
import { SecurityGroup } from "./security/security-group";
import { TwoStepGroup } from "./two-step/two-step-group";

/** The photo and the contact details, saved together; the password has its own dialog. */
export function ProfileEditor({ profile }: { profile: MyProfile }) {
  const queryClient = useQueryClient();
  const { demo } = useAgency();
  const hasName = useSampleRole() === null;
  const hasJobTitle = profile.company !== null;
  const image = useImageDraft(profile.photoUrl);
  const form = useForm<ContactValues>({
    resolver: zodResolver(contactForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: contactValues(profile),
  });
  const draft = useSaveDraft({
    form,
    image,
    saveFields: async (values) => contactValues(await profileApi.update(values)),
    uploadImage: profileApi.uploadPhoto,
    removeImage: profileApi.removePhoto,
    refresh: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: PROFILE }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]),
  });

  return (
    <>
      <ProfileIdentity profile={profile} image={image} isPending={draft.isPending} />
      <Card>
        {(hasName || hasJobTitle) && (
          <ContactForm
            form={form}
            hasName={hasName}
            hasJobTitle={hasJobTitle}
            onSubmit={draft.onSave}
          />
        )}
        <SecurityGroup email={profile.email} />
        {!demo && <TwoStepGroup />}
        {!demo && <DevicesGroup />}
      </Card>
      <UnsavedBar {...draft} />
    </>
  );
}
