import { describe, expect, it } from "vitest";
import { emptyPhase, phaseBodyOf } from "./phase-form-schema";

describe("the phase body sent to the API", () => {
  it("sends the date and time while Publish immediately is off", () => {
    const body = phaseBodyOf({
      ...emptyPhase(),
      title: "Kick-off",
      date: "2026-12-03",
      time: "09:30",
    });
    expect(body).toMatchObject({ date: "2026-12-03", time: "09:30", publishNow: false });
  });

  it("drops the hidden date and time when Publish immediately is on", () => {
    const body = phaseBodyOf({
      ...emptyPhase(),
      title: "Kick-off",
      date: "2026-12-03",
      time: "09:30",
      publishNow: true,
    });
    expect(body).toMatchObject({ date: null, time: null, publishNow: true });
  });

  it("sends only who is on the phase, never their notes", () => {
    const body = phaseBodyOf({ ...emptyPhase(), title: "x", teammates: [{ userId: "u1" }] });
    expect(body.teammates).toEqual([{ userId: "u1" }]);
  });
});
