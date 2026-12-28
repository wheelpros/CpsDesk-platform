import type { ContentCard, Post, StoredFile } from "@cpsdesk/contracts";
import { presentRounds } from "../../approvals/approval-round";
import { photoUrlOf } from "../../photos/photo-url";
import {
  canAnswer,
  canAskApproval,
  canEditPost,
  canManagePost,
  canPublish,
  postInputLock,
} from "../content-rules";
import type { ContentViewer } from "../content-viewer";
import type { CardRow } from "./post-cards.repository";
import type { ContentFileRow, PostRecord } from "./posts.repository";

/** Postgres answers 14:30:00; pages show 14:30. */
const shortTime = (time: string | null) => time?.slice(0, 5) ?? null;

/** The URL carries part of the content hash, so a replaced file never shows from cache. */
export const contentFileUrl = (file: { id: string; sha256: string }) =>
  `/api/content/files/${file.id}?v=${file.sha256.slice(0, 16)}`;

const toFile = (file: ContentFileRow): StoredFile => ({
  id: file.id,
  name: file.name,
  contentType: file.contentType,
  sizeBytes: file.sizeBytes,
  url: contentFileUrl(file),
});

const filesOf = (record: PostRecord, purpose: ContentFileRow["purpose"]) =>
  record.files.filter((file) => file.purpose === purpose).map(toFile);

export function presentCard(viewer: ContentViewer, row: CardRow): ContentCard {
  const { post } = row;
  return {
    id: post.id,
    title: post.title,
    client:
      post.clientAccountId && row.clientName
        ? { id: post.clientAccountId, name: row.clientName }
        : null,
    type: post.type,
    platform: post.platform,
    shape: post.shape,
    stage: row.stage,
    approval: post.approval,
    date: post.date,
    time: shortTime(post.time),
    coverUrl:
      row.cover.id && row.cover.sha256
        ? contentFileUrl({ id: row.cover.id, sha256: row.cover.sha256 })
        : null,
    imageCount: row.imageCount,
    progress: viewer.kind === "staff" ? { done: row.done, total: row.team } : null,
    can:
      viewer.kind === "staff"
        ? {
            edit:
              row.isTeammate ||
              canEditPost(viewer, { ...post, isOnClientTeam: row.isOnClientTeam }),
            manage: canManagePost(viewer, post),
          }
        : null,
    updatedAt: post.updatedAt.toISOString(),
  };
}

/** One post in the viewer's shape. A client never gets the team, notes, team files or priority. */
export function presentPost(viewer: ContentViewer, record: PostRecord): Post {
  const { post } = record;
  const core = {
    id: post.id,
    title: post.title,
    client:
      post.clientAccountId && record.clientName
        ? { id: post.clientAccountId, name: record.clientName }
        : null,
    type: post.type,
    platform: post.platform,
    shape: post.shape,
    caption: post.caption,
    link: post.link,
    date: post.date,
    time: shortTime(post.time),
    stage: record.stage,
    approval: post.approval,
    images: filesOf(record, "image"),
    clientFiles: filesOf(record, "client"),
    ...presentRounds(record.rounds),
  };
  if (viewer.kind === "client") {
    return { view: "client", ...core, can: { answer: canAnswer(viewer, post, record.rounds) } };
  }
  const facts = { ...post, isOnPost: record.isOnPost, isOnClientTeam: record.isOnClientTeam };
  return {
    view: "staff",
    ...core,
    priority: post.priority,
    dueDate: post.dueDate,
    notes: post.notes,
    published: post.status === "published",
    author: record.author,
    clientLocked: record.clientLocked,
    teamFiles: filesOf(record, "team"),
    teamImages: filesOf(record, "team_image"),
    teammates: record.teammates.map((mate) => ({
      id: mate.id,
      name: mate.name,
      role: mate.role,
      photoUrl: photoUrlOf(mate.id, mate.photoSha256),
      inputs: mate.inputs,
      workNote: mate.workNote,
      assignmentNote: mate.assignmentNote,
      requireEstimate: mate.requireEstimate,
      estimateMinutes: mate.estimateMinutes,
      status: mate.status,
      active: mate.active,
    })),
    inputLock: postInputLock(post),
    can: {
      edit: canEditPost(viewer, facts),
      manage: canManagePost(viewer, facts),
      publish: canPublish(viewer),
      askApproval: canAskApproval(viewer, facts),
      setOwnStatus: record.teammates.some((mate) => mate.id === viewer.id),
    },
    version: post.version,
  };
}
