import type { AssignmentStatus, EstimatedPart } from "@cpsdesk/contracts";
import { EstimateLine } from "@/shared/estimates/estimate-line";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { AssignmentNote } from "../assignment-note";
import { ProgressPill } from "../progress-pill";
import { MemberName } from "./member-name";

interface Member extends EstimatedPart {
  name: string;
  photoUrl: string | null;
  status: AssignmentStatus;
  assignmentNote: string | null;
  workNote: string | null;
}

interface MemberRowProps {
  member: Member;
  role: string | null;
}

/** Someone assigned to a post or a phase, with their progress, estimate and notes. Read only. */
export function MemberRow({ member, role }: MemberRowProps) {
  return (
    <li className="grid gap-2 rounded-control bg-canvas px-3 py-2.5">
      <div className="flex items-center gap-2.5">
        <Avatar className="size-8">
          {member.photoUrl && <AvatarImage src={member.photoUrl} alt="" />}
          <AvatarFallback>{initialOf(member.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <MemberName name={member.name} role={role} />
        </div>
        <ProgressPill status={member.status} />
      </div>
      <AssignmentNote note={member.assignmentNote} />
      <EstimateLine {...member} />
      {member.workNote && (
        <p className="text-[13px] whitespace-pre-line text-ink-muted">
          <bdi>{member.workNote}</bdi>
        </p>
      )}
    </li>
  );
}
