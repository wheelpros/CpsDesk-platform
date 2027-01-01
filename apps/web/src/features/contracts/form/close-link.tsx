import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";

/** Back to the contracts. A draft is saved as it is typed; a form that isn't asks before it closes. */
export function CloseLink() {
  const { t } = useTranslation();
  return (
    <Link
      to="/documents"
      search={{ tab: "contracts" }}
      className={buttonVariants({ variant: "ghost" })}
    >
      {t("shared.close")}
    </Link>
  );
}
