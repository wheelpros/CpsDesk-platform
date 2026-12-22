import type { StaffPost } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { StaffApproval } from "@/features/approvals/staff-approval";
import { contentApi } from "../content-api";
import { CONTENT } from "../content-queries";

/** A post's approval for staff. Only a post with a client goes for one. */
export function PostApproval({ post }: { post: StaffPost }) {
  const queryClient = useQueryClient();
  if (!post.client) return null;
  return (
    <StaffApproval
      client={post.client}
      subject={post}
      canAsk={post.can.askApproval}
      onAsk={(ask) => contentApi.askApproval(post.id, ask)}
      onWithdraw={() => contentApi.withdrawApproval(post.id)}
      onChanged={() => queryClient.invalidateQueries({ queryKey: CONTENT })}
    />
  );
}
