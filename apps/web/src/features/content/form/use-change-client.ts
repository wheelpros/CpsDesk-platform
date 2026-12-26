import type { ContentOptions, StaffPost } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import { toast } from "@/shared/ui/sonner";
import { contentTeamOptionsQuery } from "../content-queries";
import { mayAskApproval } from "./model/may-ask-approval";
import { clientIdOf, type PostFormValues } from "./model/post-form-schema";

interface ChangeClientOptions {
  form: UseFormReturn<PostFormValues>;
  options: ContentOptions;
  post?: StaffPost;
}

/** A new client brings a new team: people who aren't on it come off the post, by name. */
export function useChangeClient({ form, options, post }: ChangeClientOptions) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  return async (next: string) => {
    const { queryKey } = contentTeamOptionsQuery(clientIdOf(form.getValues("clientId")));
    const team = queryClient.getQueryData(queryKey)?.people ?? [];
    const known = new Map([...(post?.teammates ?? []), ...team].map(({ id, name }) => [id, name]));
    form.setValue("clientId", next, { shouldDirty: true });
    if (!mayAskApproval(options, post, next)) form.setValue("ask.wanted", false);
    form.setValue("ask.approver", null);

    const pool = await queryClient.ensureQueryData(contentTeamOptionsQuery(clientIdOf(next)));
    if (form.getValues("clientId") !== next) return;
    const isOnTeam = (userId: string) => pool.people.some(({ id }) => id === userId);
    const teammates = form.getValues("teammates");
    const leaving = teammates.filter(({ userId }) => !isOnTeam(userId));
    if (!leaving.length) return;
    form.setValue(
      "teammates",
      teammates.filter(({ userId }) => isOnTeam(userId)),
      { shouldDirty: true },
    );
    const names = leaving.map(({ userId }) => isolate(known.get(userId) ?? t("approvals.someone")));
    toast.warning(
      t("content.form.teammatesRemoved", {
        count: names.length,
        names: formatList(names, i18n.language),
      }),
    );
  };
}
