import { showcaseCopy } from "@cpsdesk/db";
import { coverSvg } from "../images/artwork";
import { jpeg } from "../images/render";
import type { Visitor } from "../showcase-api";
import { ownerEmailOf, type ShowcaseContext } from "../showcase-context";
import { daysFromToday } from "./notes";

const { companies, content: c } = showcaseCopy;

type Stage = "draft" | "awaiting" | "live" | "scheduled";

interface DemoPost {
  company: string;
  title: string;
  caption: string;
  type: "social" | "photos" | "articles" | "events";
  shape: "square" | "portrait" | "landscape";
  platform: string;
  images: number;
  stage: Stage;
}

const posts = (): DemoPost[] => [
  {
    company: companies.oasis.ar,
    title: c.iftar.ar,
    caption: c.iftarCaption.ar,
    type: "social",
    shape: "square",
    platform: "Instagram",
    images: 1,
    stage: "live",
  },
  {
    company: companies.nile.ar,
    title: c.summerLooks.ar,
    caption: c.summerLooksCaption.ar,
    type: "photos",
    shape: "portrait",
    platform: "Instagram",
    images: 3,
    stage: "awaiting",
  },
  {
    company: companies.lumen.ar,
    title: c.smileTips.ar,
    caption: c.smileTipsCaption.ar,
    type: "articles",
    shape: "landscape",
    platform: "LinkedIn",
    images: 1,
    stage: "draft",
  },
  {
    company: companies.cedar.ar,
    title: c.villaOpening.ar,
    caption: c.villaOpeningCaption.ar,
    type: "events",
    shape: "landscape",
    platform: "Snapchat",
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
  for (const post of posts()) {
    const fields = await fieldsOf(ctx, post);
    const { id } = await director.write<{ id: string }>("POST", "/api/content", fields);
    await addImages(director, id, post);
    if (post.stage === "awaiting" || post.stage === "live") {
      await director.write("POST", `/api/content/${id}/approval`, { note: c.askNote.ar });
    }
    if (post.stage === "live") {
      const owner = await ctx.as(ownerEmailOf(post.company));
      const { rounds } = await owner.get<ClientPost>(`/api/content/${id}`);
      const [{ id: roundId, revision }] = rounds;
      await owner.write("POST", `/api/content/${id}/approval/answer`, {
        roundId,
        revision,
        answer: "approved",
        comment: c.approvedComment.ar,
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
