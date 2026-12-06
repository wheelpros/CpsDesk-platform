import type { ChatCounterpart } from "@cpsdesk/contracts";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { cn } from "@/shared/lib/cn";

interface CounterpartAvatarProps {
  counterpart: ChatCounterpart;
  online?: boolean;
  size?: "sm" | "md" | "lg";
}

/** A person's photo or initial, round; a client company's, rounded square. A dot while online. */
export function CounterpartAvatar({
  counterpart,
  online = false,
  size = "sm",
}: CounterpartAvatarProps) {
  const company = counterpart.role === "client";
  return (
    <span className="relative shrink-0" aria-hidden>
      <Avatar size={size} className={cn(company && "rounded-xl")}>
        {counterpart.photoUrl && <AvatarImage src={counterpart.photoUrl} alt="" />}
        <AvatarFallback>{initialOf(counterpart.name)}</AvatarFallback>
      </Avatar>
      {online && (
        <span className="absolute end-0 bottom-0 size-3 rounded-full border-2 border-surface bg-online" />
      )}
    </span>
  );
}
