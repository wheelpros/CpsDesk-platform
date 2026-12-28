import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { savedLinkQuery } from "../demos-api";
import { LinkDetails } from "./link-details";
import { LinkWindow } from "./link-window";

interface ShowLinkProps {
  linkId: string;
  onClose: () => void;
}

/** The link of a demo made earlier. */
export function ShowLink({ linkId, onClose }: ShowLinkProps) {
  const { t } = useTranslation();
  const saved = useQuery(savedLinkQuery(linkId));
  return (
    <LinkWindow title={t("sales.demos.link.title")} onClose={onClose}>
      {saved.isPending && <LoadingRows />}
      {saved.isError && !saved.data && (
        <LoadFailure
          error={saved.error}
          notFoundMessage={t("sales.demos.link.notKept")}
          onRetry={() => void saved.refetch()}
        />
      )}
      {saved.data && <LinkDetails linkId={linkId} saved={saved.data} onClose={onClose} />}
    </LinkWindow>
  );
}
