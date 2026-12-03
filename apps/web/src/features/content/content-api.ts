import {
  clientContentSchema,
  contentOptionsSchema,
  contentPageSchema,
  contentTeamOptionsSchema,
  createdPostSchema,
  postSchema,
  type AnswerApproval,
  type ClientContent,
  type ContentFileKind,
  type ContentListQuery,
  type ContentOptions,
  type ContentPage,
  type ContentTeamOptions,
  type ContentWorkStatus,
  type CreatePostInput,
  type CreatedPost,
  type Post,
  type UpdatePostInput,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

/** What the Content page asks for; unset filters stay out of the address. */
export type ContentQuery = Partial<Omit<ContentListQuery, "page" | "sort">> &
  Pick<ContentListQuery, "page" | "sort">;

const nothing = z.null();

function withParams(path: string, params: Record<string, string | number | null | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

const formWith = (file: File) => {
  const body = new FormData();
  body.append("file", file);
  return body;
};

const post = (id: string) => `/content/${encodeURIComponent(id)}`;

/** Content posts. Staff and clients call the same routes and get their own shape back. */
export const contentApi = {
  page: (query: ContentQuery): Promise<ContentPage> =>
    request(contentPageSchema, withParams("/content", { ...query })),
  options: (): Promise<ContentOptions> => request(contentOptionsSchema, "/content/options"),
  teamOptions: (clientId: string | null): Promise<ContentTeamOptions> =>
    request(contentTeamOptionsSchema, withParams("/content/team-options", { client: clientId })),
  get: (id: string): Promise<Post> => request(postSchema, post(id)),
  create: (input: CreatePostInput): Promise<CreatedPost> =>
    request(createdPostSchema, "/content", send("POST", input)),
  update: (id: string, input: UpdatePostInput): Promise<Post> =>
    request(postSchema, post(id), send("PATCH", input)),
  delete: (id: string) => request(nothing, post(id), send("DELETE", { confirm: "DELETE" })),

  setMyStatus: (id: string, status: ContentWorkStatus): Promise<Post> =>
    request(postSchema, `${post(id)}/my-status`, send("PUT", { status })),
  setMyNote: (id: string, workNote: string): Promise<Post> =>
    request(postSchema, `${post(id)}/my-note`, send("PUT", { workNote })),

  addFile: (id: string, kind: ContentFileKind, file: File): Promise<Post> =>
    request(postSchema, `${post(id)}/files?kind=${kind}`, { method: "POST", body: formWith(file) }),
  removeFile: (id: string, fileId: string): Promise<Post> =>
    request(postSchema, `${post(id)}/files/${encodeURIComponent(fileId)}`, send("DELETE")),

  askApproval: (id: string, note: string): Promise<Post> =>
    request(postSchema, `${post(id)}/approval`, send("POST", { note })),
  withdrawApproval: (id: string): Promise<Post> =>
    request(postSchema, `${post(id)}/approval`, send("DELETE")),
  answer: (id: string, answer: AnswerApproval): Promise<Post> =>
    request(postSchema, `${post(id)}/approval/answer`, send("POST", answer)),

  clientContent: (clientId: string, page: number): Promise<ClientContent> =>
    request(clientContentSchema, `/clients/${encodeURIComponent(clientId)}/content?page=${page}`),
};
