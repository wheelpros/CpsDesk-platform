import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";

interface NewContractLinkProps {
  /** Already chosen, from the client's own profile. */
  clientId?: string;
  className?: string;
}

export function NewContractLink({ clientId, className }: NewContractLinkProps) {
  const { t } = useTranslation();
  return (
    <Link
      to="/documents/contracts/new"
      search={{ client: clientId }}
      className={cn(buttonVariants(), className)}
    >
      <Plus aria-hidden />
      {t("contracts.new")}
    </Link>
  );
}
