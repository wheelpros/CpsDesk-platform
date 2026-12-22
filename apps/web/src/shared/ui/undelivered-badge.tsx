import { useTranslation } from "react-i18next";
import { Badge } from "./badge";

/** Beside someone whose invitation email hasn't gone out, wherever people are listed. */
export function UndeliveredBadge() {
  const { t } = useTranslation();
  return (
    <Badge variant="warn" size="sm">
      {t("shared.emailNotDelivered")}
    </Badge>
  );
}
