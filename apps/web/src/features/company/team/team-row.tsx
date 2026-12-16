import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";

interface TeamRowProps {
  name: ReactNode;
  initial: string;
  photoUrl?: string | null;
  detail: ReactNode;
  actions?: ReactNode;
}

/** Someone on the team or on the way: avatar, name, one line about them, and what can be done. */
export function TeamRow({ name, initial, photoUrl, detail, actions }: TeamRowProps) {
  return (
    <li className="flex items-center gap-3.5 border-t border-line py-3.5 first:border-t-0 wide:first:pt-0">
      <Avatar className="size-11">
        {photoUrl && <AvatarImage src={photoUrl} alt="" />}
        <AvatarFallback>{initialOf(initial)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-bold">{name}</p>
        <p className="mt-0.5 text-start text-[13px] break-all text-ink-muted">{detail}</p>
      </div>
      {actions && <div className="flex gap-1">{actions}</div>}
    </li>
  );
}
