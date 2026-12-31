import type { ContractStatus } from "@cpsdesk/contracts";
import {
  CircleCheck,
  FilePenLine,
  History,
  MessageCircle,
  Signature,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";

const LOOKS: Record<
  ContractStatus,
  { icon: LucideIcon; variant: ComponentProps<typeof Badge>["variant"] }
> = {
  draft: { icon: FilePenLine, variant: "neutral" },
  waiting: { icon: Signature, variant: "warn" },
  changes: { icon: MessageCircle, variant: "danger" },
  signed: { icon: CircleCheck, variant: "success" },
  ended: { icon: History, variant: "neutral" },
};

export function ContractStatusBadge({ status }: { status: ContractStatus }) {
  const { t } = useTranslation();
  const { icon: Icon, variant } = LOOKS[status];
  return (
    <Badge variant={variant}>
      <Icon aria-hidden />
      {t(`contracts.status.${status}`)}
    </Badge>
  );
}
