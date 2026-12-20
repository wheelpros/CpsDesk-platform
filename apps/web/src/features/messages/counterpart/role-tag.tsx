import type { ChatCounterpart } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";

export function roleOf(person: Pick<ChatCounterpart, "clientRole" | "role">) {
  return person.role === "client" ? (person.clientRole ?? "removed") : person.role;
}

export function RoleTag({ person }: { person: ChatCounterpart }) {
  const { t } = useTranslation();
  return (
    <Badge size="sm" className="max-w-full whitespace-normal text-start leading-4">
      {t(`messages.roles.${roleOf(person)}`)}
    </Badge>
  );
}
