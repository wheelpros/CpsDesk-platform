import { expect, it, vi } from "vitest";
import { sendFiles } from "./send-files";

const file = (name: string) => new File(["x"], name);

it("takes files off before adding, and keeps only what failed to try again", async () => {
  const calls: string[] = [];
  const good = file("good.png");
  const bad = file("bad.png");
  const list = {
    saved: [{ id: "f1", name: "old.png" }],
    add: vi.fn(async (added: File) => {
      calls.push(`add ${added.name}`);
      if (added === bad) throw new Error("offline");
    }),
    remove: vi.fn(async (id: string) => {
      calls.push(`remove ${id}`);
    }),
  };
  const sent = await sendFiles({ image: { add: [bad, good], remove: ["f1"] } }, { image: list });
  expect(calls).toEqual(["remove f1", "add bad.png", "add good.png"]);
  expect(sent).toEqual({
    left: { image: { add: [bad], remove: [] } },
    failedNames: ["bad.png"],
  });
});

it("names a file that couldn't be taken off", async () => {
  const list = {
    saved: [{ id: "f1", name: "old.png" }],
    add: async () => undefined,
    remove: async () => Promise.reject(new Error("offline")),
  };
  const sent = await sendFiles({ team: { add: [], remove: ["f1"] } }, { team: list });
  expect(sent.failedNames).toEqual(["old.png"]);
  expect(sent.left.team.remove).toEqual(["f1"]);
});
