import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { messagesApi } from "../messages-api";
import { messageSettingsQuery } from "../messages-queries";

/** Whether this person is emailed about messages they haven't read, and the switch. */
export function useEmailUnread() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const settings = useQuery(messageSettingsQuery);
  const save = useMutation({
    mutationFn: (emailUnread: boolean) => messagesApi.saveSettings({ emailUnread }),
    onSuccess: (saved) => {
      queryClient.setQueryData(messageSettingsQuery.queryKey, saved);
      toast.success(t(saved.emailUnread ? "messages.notify.emailOn" : "messages.notify.emailOff"));
    },
    onError: (error) => toast.error(errorMessage(error, t, {}, "messages.notify.failed")),
  });
  return { settings, save };
}
