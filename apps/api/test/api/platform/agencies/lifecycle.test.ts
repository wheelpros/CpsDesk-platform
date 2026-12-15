import { afterEach, describe, expect, it } from "vitest";
import { list } from "../../../../src/cli/agencies/list";
import { rename } from "../../../../src/cli/agencies/rename";
import { ActiveStreams } from "../../../../src/modules/live/active-streams";
import { openEventStream } from "../../support/event-stream";
import { changeStatus, platformAccess } from "../../support/platform-access";
import { hostOf } from "../../support/test-app";
import { twoAgencies } from "../../support/two-agencies";

const agencies = twoAgencies();
const { call, cookies } = agencies;

const access = () => platformAccess(agencies.testApp);
const run = (change: Parameters<typeof changeStatus>[1], subdomain = "beta") =>
  changeStatus(agencies.testApp, change, subdomain);
const move = (from: string, to: string) => rename.run(["--subdomain", from, "--to", to], access());
const statusOf = async (subdomain: string, url = "/api/clients") =>
  (await call("GET", url, hostOf(subdomain))).statusCode;

describe("suspending an agency", () => {
  afterEach(() => run("reactivate"));

  it("closes its address to everyone, and leaves the other agency alone", async () => {
    expect(await run("suspend")).toMatch(/^beta is suspended/);
    expect(await statusOf("beta", "/api/agency")).toBe(404);
    expect(await statusOf("beta")).toBe(404);
    expect(await statusOf("acme")).toBe(200);
  });

  it("changes nothing the second time, and keeps sessions for the return", async () => {
    await run("suspend");
    expect(await run("suspend")).toMatch(/^Nothing to do/);
    await run("reactivate");
    expect(await statusOf("beta")).toBe(200);
  });

  it("ends its open live streams, not the other agency's", async () => {
    const { app } = agencies.testApp;
    await app.listen(0, "127.0.0.1");
    const url = await app.getUrl();
    const beta = await openEventStream(url, "/api/live/stream", cookies.beta!, "beta");
    const acme = await openEventStream(url, "/api/live/stream", cookies.acme!, "acme");
    let acmeEnded = false;
    void acme.ended.then(() => (acmeEnded = true));

    await run("suspend");
    await app.get(ActiveStreams).sweep();

    await beta.ended;
    expect(acmeEnded).toBe(false);
    acme.close();
  });
});

describe("archiving an agency", () => {
  it("needs suspension first, and signs everyone out for good", async () => {
    await expect(run("archive")).rejects.toThrow(/is active/);
    await run("suspend");
    expect(await run("archive")).toMatch(/^beta is archived/);
    await expect(run("reactivate")).rejects.toThrow(/is archived/);
    expect((await list.run([], access())).lines).toContainEqual(
      expect.stringMatching(/^beta\tarchived\t/),
    );

    await run("restore");
    await run("reactivate");
    expect(await statusOf("beta", "/api/agency")).toBe(200);
    expect(await statusOf("beta")).toBe(401);
  });
});

describe("renaming an agency", () => {
  const movedFrom = async (subdomain: string) => {
    const reply = await call("GET", "/api/agency/moved", hostOf(subdomain));
    return reply.statusCode === 200 ? reply.json().origin : reply.statusCode;
  };

  it("answers at the new address and points there from the old one", async () => {
    const before = (await call("GET", "/api/agency", hostOf("acme"))).json().id;
    expect((await move("acme", "acme-studio")).isComplete).toBe(true);
    expect((await call("GET", "/api/agency", hostOf("acme-studio"))).json().id).toBe(before);
    expect(await statusOf("acme", "/api/agency")).toBe(404);
    expect(await movedFrom("acme")).toBe("https://acme-studio.cpsdesk.test");
    expect((await move("acme", "acme-studio")).lines[0]).toMatch(/already renamed/);
  });

  it("never points to a suspended agency, or from a name nobody had", async () => {
    await run("suspend", "acme-studio");
    expect(await movedFrom("acme")).toBe(404);
    await run("reactivate", "acme-studio");
    expect(await movedFrom("nobody")).toBe(404);
    expect(await movedFrom("acme-studio")).toBe(404);
  });

  it("refuses reserved names and names that belong or belonged to another agency", async () => {
    await expect(move("beta", "admin")).rejects.toThrow(/is reserved/);
    await expect(move("beta", "acme")).rejects.toThrow(/used to have/);
    await expect(move("beta", "acme-studio")).rejects.toThrow(/used to have/);
    await expect(move("nobody", "somebody")).rejects.toThrow(/No agency/);
  });

  it("lets an agency go back to its old name", async () => {
    expect((await move("acme-studio", "acme")).isComplete).toBe(true);
    expect(await movedFrom("acme-studio")).toBe("https://acme.cpsdesk.test");
  });
});
