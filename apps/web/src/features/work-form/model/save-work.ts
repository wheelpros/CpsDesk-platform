import type { FileChanges } from "@/shared/ui/files/files-field";
import type { ScheduleBody } from "./schedule";

/** One file to add or take off, once there is a post or phase to hang it on. */
export interface FileJob {
  name: string;
  clientSees: boolean;
  send: (id: string) => Promise<unknown>;
}

/** What the picked and removed files of one kind come to. */
export const fileJobs = (
  { add, remove }: FileChanges,
  kind: {
    clientSees: boolean;
    /** What the record holds now, to name a file that couldn't be taken off. */
    saved: readonly { id: string; name: string }[];
    add: (id: string, file: File) => Promise<unknown>;
    remove: (id: string, fileId: string) => Promise<unknown>;
  },
): FileJob[] => [
  ...remove.map((fileId) => ({
    name: kind.saved.find((file) => file.id === fileId)?.name ?? "",
    clientSees: kind.clientSees,
    send: (id: string) => kind.remove(id, fileId),
  })),
  ...add.map((file) => ({
    name: file.name,
    clientSees: kind.clientSees,
    send: (id: string) => kind.add(id, file),
  })),
];

/** Both calls carry the form's one key, so trying again after a lost reply goes through. */
export interface WorkApi {
  create: (schedule: ScheduleBody, saveKey: string) => Promise<{ id: string; isNew: boolean }>;
  update: (id: string, schedule: ScheduleBody, base: SaveBase) => Promise<unknown>;
}

interface SaveBase {
  version: number;
  saveKey: string;
}

interface WorkSave {
  api: WorkApi;
  /** The post or phase being edited; none for a new one. */
  saved?: { id: string; version: number };
  saveKey: string;
  schedule: ScheduleBody;
  /** What to save first to keep it from the client until the files are in. */
  held: ScheduleBody | null;
  files: readonly FileJob[];
  /** Asks the client to approve, when that was ticked. */
  ask: ((id: string) => Promise<unknown>) | null;
  /** Saves the editor's own part, when they changed it. */
  own: ((id: string) => Promise<unknown>) | null;
}

export interface WorkSaved {
  id: string;
  failedFiles: string[];
  /** Saved but kept from the client: a file is missing, or publishing it failed. */
  isHeldBack: boolean;
  /** Whether the client was asked to approve; false when it was asked for and didn't happen. */
  askedApproval: boolean | null;
  /** The editor's own part didn't go through. */
  isOwnPartLeft: boolean;
}

const NEW_VERSION = 1;

const succeeds = (work: Promise<unknown>) =>
  work.then(
    () => true,
    () => false,
  );

/**
 * Saves the words, then the files, then lets the client see it or asks them to
 * approve, and last the editor's own part, which may need all of it. Only the
 * first save can fail the whole: after it the work is kept, and whatever
 * didn't go through is reported instead.
 */
export async function saveWork(save: WorkSave): Promise<WorkSaved> {
  const base = { version: save.saved?.version ?? NEW_VERSION, saveKey: save.saveKey };
  const id = await saveWords(save, save.held ?? save.schedule, base);

  const failed: FileJob[] = [];
  for (const job of save.files) {
    if (!(await succeeds(job.send(id)))) failed.push(job);
  }
  const isComplete = !failed.some((job) => job.clientSees);

  const isReleased =
    !save.held || (isComplete && (await succeeds(save.api.update(id, save.schedule, base))));
  const askedApproval = save.ask ? isComplete && (await succeeds(save.ask(id))) : null;
  const isOwnPartLeft = save.own !== null && !(await succeeds(save.own(id)));
  return {
    id,
    failedFiles: failed.map((job) => job.name),
    isHeldBack: !isReleased,
    askedApproval,
    isOwnPartLeft,
  };
}

async function saveWords({ api, saved }: WorkSave, schedule: ScheduleBody, base: SaveBase) {
  if (saved) {
    await api.update(saved.id, schedule, base);
    return saved.id;
  }
  const { id, isNew } = await api.create(schedule, base.saveKey);
  // An earlier try made it and its reply was lost: what was typed since goes in as an edit.
  if (!isNew) await api.update(id, schedule, base);
  return id;
}
