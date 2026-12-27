import { sharedSampleTexts, type SamplePost, type SampleSet } from "@cpsdesk/db";
import { coverSvg } from "../images/artwork";
import { jpeg } from "../images/render";
import type { Visitor } from "../showcase-api";
import type { ShowcaseContext } from "../showcase-context";
import { daysFromToday } from "./notes";

const { approvals } = sharedSampleTexts;

type Stage = "draft" | "awaiting" | "live" | "scheduled";

interface DemoPost {
  company: string;
  title: string;
  caption: string;
  platform: string;
  type: "social" | "photos" | "articles" | "events";
  shape: "square" | "portrait" | "landscape";
  images: number;
  stage: Stage;
}

const written = ({ title, caption, platform }: SamplePost) => ({
  title: title.ar,
  caption: caption.ar,
  platform,
});

const postsIn = ({ clients, posts }: SampleSet["texts"]): DemoPost[] => [
  {
    company: clients.first.name.ar,
    ...written(posts.live),
    type: "social",
    shape: "square",
    images: 1,
    stage: "live",
  },
  {
    company: clients.fourth.name.ar,
    ...written(posts.awaiting),
    type: "photos",
    shape: "portrait",
    images: 3,
    stage: "awaiting",
  },
  {
    company: clients.second.name.ar,
    ...written(posts.draft),
    type: "articles",
    shape: "landscape",
    images: 1,
    stage: "draft",
  },
  {
    company: clients.third.name.ar,
    ...written(posts.scheduled),
    type: "events",
    shape: "landscape",
    images: 1,
    stage: "scheduled",
  },
];

/** What the client answers: the ask and the version they have open. */
type ClientPost = { rounds: [{ id: string; revision: number }] };

const SIZES = { square: [1080, 1080], portrait: [1080, 1350], landscape: [1200, 675] } as const;

/** Posts at every stage: a draft, one with its client, one scheduled and one live. */
export async function seedContent(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  for (const post of postsIn(ctx.sample.texts)) {
    const fields = await fieldsOf(ctx, post);
    const { id } = await director.write<{ id: string }>("POST", "/api/content", fields);
    await addImages(director, id, post);
    if (post.stage === "awaiting" || post.stage === "live") {
      await director.write("POST", `/api/content/${id}/approval`, { note: approvals.ask.ar });
    }
    if (post.stage === "live") {
      const owner = await ctx.as(ctx.ownerEmailOf(post.company));
      const { rounds } = await owner.get<ClientPost>(`/api/content/${id}`);
      const [{ id: roundId, revision }] = rounds;
      await owner.write("POST", `/api/content/${id}/approval/answer`, {
        roundId,
        revision,
        answer: "approved",
        comment: approvals.approved.ar,
      });
      const { version } = await director.get<{ version: number }>(`/api/content/${id}`);
      await director.write("PATCH", `/api/content/${id}`, { ...fields, publishNow: true, version });
    }
  }
}

async function fieldsOf(ctx: ShowcaseContext, post: DemoPost) {
  const scheduled = post.stage === "scheduled";
  return {
    title: post.title,
    clientId: await ctx.clientId(post.company),
    platform: post.platform,
    type: post.type,
    shape: post.shape,
    caption: post.caption,
    link: null,
    priority: "medium",
    dueDate: daysFromToday(scheduled ? 3 : 7),
    notes: null,
    date: scheduled ? daysFromToday(5) : null,
    time: scheduled ? "18:00" : null,
    publishNow: false,
    teammates: [],
  };
}

async function addImages(author: Visitor, postId: string, post: DemoPost) {
  const [width, height] = SIZES[post.shape];
  for (let i = 0; i < post.images; i++) {
    const image = await jpeg(coverSvg(`${post.title}-${i}`, width, height), `image-${i + 1}.jpg`);
    await author.upload("POST", `/api/content/${postId}/files?kind=image`, image);
  }
}
