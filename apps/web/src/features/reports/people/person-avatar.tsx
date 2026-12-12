import type { ReportPerson } from "@cpsdesk/contracts";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { usePersonName } from "./use-person-name";

export function PersonAvatar({ person }: { person: ReportPerson }) {
  const nameOf = usePersonName();
  return (
    <Avatar>
      {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
      <AvatarFallback aria-hidden>{initialOf(nameOf(person))}</AvatarFallback>
    </Avatar>
  );
}
