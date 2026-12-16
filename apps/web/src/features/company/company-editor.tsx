import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import type { MyCompany } from "@cpsdesk/contracts";
import { PROFILE } from "@/features/profile/profile-api";
import { Card } from "@/shared/ui/card";
import { useImageDraft } from "@/shared/ui/image-field/use-image-draft";
import { UnsavedBar } from "@/shared/ui/settings/unsaved-bar";
import { useSaveDraft } from "@/shared/ui/settings/use-save-draft";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { COMPANY, companyApi } from "./company-api";
import { CompanyIdentity } from "./company-identity";
import type { CompanyTab } from "./company-tabs";
import { CompanyForm } from "./details/company-form";
import { companyForm, companyValues, type CompanyValues } from "./details/company-values";
import { TeamSection } from "./team/team-section";

/** The logo and the details are saved together; each change to the team happens at once. */
export function CompanyEditor({ company }: { company: MyCompany }) {
  const queryClient = useQueryClient();
  const { tab = "company" } = useSearch({ from: "/app/settings" });
  const navigate = useNavigate({ from: "/settings" });
  const open = (next: CompanyTab) =>
    void navigate({ search: { tab: next === "company" ? undefined : next }, replace: true });

  const image = useImageDraft(company.logoUrl);
  const form = useForm<CompanyValues>({
    resolver: zodResolver(companyForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: companyValues(company),
  });
  const draft = useSaveDraft({
    form,
    image,
    saveFields: async (values) => companyValues(await companyApi.update(values)),
    uploadImage: companyApi.uploadLogo,
    removeImage: companyApi.removeLogo,
    refresh: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: COMPANY }),
        queryClient.invalidateQueries({ queryKey: PROFILE }),
      ]),
    onInvalid: () => open("company"),
  });

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => open(next as CompanyTab)}
      className="grid gap-4 wide:gap-5.5"
    >
      <CompanyIdentity company={company} image={image} isPending={draft.isPending} />
      {/* Stays mounted, so a look at the team never loses what was typed. */}
      <TabsContent value="company" forceMount className="data-[state=inactive]:hidden">
        <Card>
          <CompanyForm form={form} onSubmit={draft.onSave} />
        </Card>
      </TabsContent>
      <TabsContent value="team">
        <TeamSection />
      </TabsContent>
      <UnsavedBar {...draft} />
    </Tabs>
  );
}
