import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { MyProfile } from "@cpsdesk/contracts";
import { toast } from "@/shared/ui/sonner";
import { PROFILE, profileApi, TEAM } from "./profile-api";

/** Saves part of the profile, then refreshes the places that show the person's name. */
export function useSaveProfile(onSaved: (saved: MyProfile) => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: profileApi.update,
    onSuccess: async (saved) => {
      toast.success(t("profile.details.saved"));
      queryClient.setQueryData(PROFILE, saved);
      onSaved(saved);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: TEAM }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]);
    },
  });
}
