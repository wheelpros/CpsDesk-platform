import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { publicLinkOf } from "./public-link";

/** Copies an inquiry's public link and says whether it worked. */
export function useCopyLink() {
  const { t } = useTranslation();
  return async (slug: string) => {
    try {
      await navigator.clipboard.writeText(publicLinkOf(slug));
      toast.success(t("inquiries.link.copied"));
    } catch {
      toast.error(t("inquiries.link.copyFailed"));
    }
  };
}
