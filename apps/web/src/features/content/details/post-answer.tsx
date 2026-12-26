import type { ClientPost } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { ClientAnswer } from "@/features/approvals/client-answer";
import { contentApi } from "../content-api";
import { CONTENT } from "../content-queries";

/** The client's answer about a post. */
export function PostAnswer({ post }: { post: ClientPost }) {
  const queryClient = useQueryClient();
  return (
    <ClientAnswer
      canAnswer={post.can.answer}
      waitingFor={post.waitingFor}
      rounds={post.rounds}
      onAnswer={(answer) => contentApi.answer(post.id, answer)}
      onChanged={() => queryClient.invalidateQueries({ queryKey: CONTENT })}
    />
  );
}
