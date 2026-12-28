import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import type { OwnWork } from "./own-part-schema";
import { FilesNotSent } from "./send-files";
import { useOwnPart } from "./use-own-part";

type Input = "caption" | "link" | "image";
type Work = ReturnType<typeof useOwnPart<Input, "image">>;

const save = vi.fn(async (_part: unknown) => undefined);
const open = vi.fn(async () => undefined);
const addFile = vi.fn(async (_file: File) => undefined);
let work: Work;
let close: () => Promise<void>;

const todo: OwnWork = {
  status: "todo",
  requireEstimate: false,
  estimateMinutes: null,
  workNote: null,
};

function Harness({ part, lock }: { part: OwnWork; lock: "review" | null }) {
  work = useOwnPart<Input, "image">({
    part: { ...part, inputs: ["caption", "image"] },
    lock,
    texts: { text: "", link: null },
    textInput: "caption",
    limits: { textMax: 100, linkMax: 100 },
    files: { image: { saved: [], add: addFile, remove: async () => undefined } },
    stateOf: ({ text }, { image }) => ({
      caption: text !== "",
      link: false,
      image: image.add.length > 0,
    }),
    save,
    queryKey: ["work"],
    open,
  });
  // Read here so the form tracks it, as its fields would.
  void work.form.formState.errors;
  return null;
}

async function start(part = todo, lock: "review" | null = null) {
  const root = createRoot(document.createElement("div"));
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <Harness part={part} lock={lock} />
      </QueryClientProvider>,
    ),
  );
  close = () => act(async () => root.unmount());
}

const status = () => work.form.getValues("status");
const write = (text: string) => act(async () => work.form.setValue("text", text));
const submit = () => act(async () => work.submit());
const picture = () => new File(["x"], "a.png");

beforeAll(() => applyLocale("en"));
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
});
afterEach(() => close());

describe("a teammate's own part", () => {
  it("moves to In progress as they fill something in, until they choose for themselves", async () => {
    await start();
    await write("<p>Hello</p>");
    expect(status()).toBe("in_progress");
    await act(async () => work.onStatus("todo"));
    await write("<p>Hello again</p>");
    expect(status()).toBe("todo");
  });

  it("won't finish while something they were given is empty", async () => {
    await start();
    await write("<p>Hello</p>");
    await act(async () => work.onStatus("done"));
    expect(work.missing).toEqual([]);
    await submit();
    expect(work.missing).toEqual(["image"]);
    expect(save).not.toHaveBeenCalled();

    await act(async () => work.onFiles("image")({ add: [picture()], remove: [] }));
    await submit();
    expect(addFile).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ status: "done", text: { from: "", to: "<p>Hello</p>" } }),
    );
    expect(open).toHaveBeenCalledOnce();
  });

  it("saves nothing else while a file didn't go through, and keeps it to try again", async () => {
    await start();
    addFile.mockRejectedValueOnce(new Error("offline"));
    await act(async () => work.onFiles("image")({ add: [picture()], remove: [] }));
    await submit();
    expect(work.error).toBeInstanceOf(FilesNotSent);
    expect(save).not.toHaveBeenCalled();
    expect(work.files.image.add).toHaveLength(1);
    await submit();
    expect(save).toHaveBeenCalledOnce();
  });

  it("finishes without its inputs while these are locked, and sends none of them", async () => {
    await start(todo, "review");
    await write("<p>Too late</p>");
    await act(async () => work.onStatus("done"));
    await submit();
    expect(save).toHaveBeenCalledExactlyOnceWith({ status: "done", workNote: "" });
  });

  it("starts the work with its estimate, and drops an unsaved one on going back", async () => {
    await start({ ...todo, requireEstimate: true });
    await act(async () => work.onEstimate({ hours: "1", minutes: "" }));
    expect(status()).toBe("in_progress");
    await act(async () => work.onStatus("todo"));
    expect(work.form.getValues("estimate")).toEqual({ hours: "", minutes: "" });
  });
});
