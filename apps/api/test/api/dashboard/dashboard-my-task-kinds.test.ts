import { describe, expect, it } from "vitest";
import type { MyWork, TeamWork } from "@cpsdesk/contracts";
import { contentTestbed, createPost } from "../content/content-testbed";
import { inquiryFixtures } from "../support/inquiry-fixtures";

const bed = contentTestbed();

const myWork = async (cookie: string): Promise<MyWork> =>
  (await bed.f.call(cookie, "GET", "/api/dashboard/my-work")).json();

const ofType = (work: MyWork, type: MyWork["items"][number]["type"]) =>
  work.items.filter((item) => item.type === type).map((item) => item.title);

describe("my tasks beyond phases", () => {
  it("lists the posts I'm on, drafts included, and what I still have to add", async () => {
    const shared = await createPost(bed, bed.as.director, {
      title: "Teammate post",
      publishNow: true,
      teammates: [{ userId: bed.ids.manager }],
    });
    await createPost(bed, bed.as.director, {
      title: "Draft post with my part",
      caption: "<p>Ready</p>",
      link: null,
      teammates: [{ userId: bed.ids.manager, inputs: ["caption", "link", "image"] }],
    });
    await createPost(bed, bed.as.director, { title: "Draft without me" });
    const work = await myWork(bed.as.manager);
    expect(ofType(work, "content")).toContain("Teammate post");
    expect(work.items.find((item) => item.title === "Draft post with my part")).toMatchObject({
      missing: ["link", "image"],
    });
    expect(ofType(work, "content")).not.toContain("Draft without me");
    expect(
      work.items.find((item) => item.type === "content" && item.postId === shared),
    ).toMatchObject({ myStatus: "todo", clientName: "Northwind Trading", missing: [] });
  });

  it("lists new leads on my inquiries until they are contacted", async () => {
    const use = inquiryFixtures(bed.testApp);
    const inquiry = await use.create(bed.as.director, { ownerUserId: bed.ids.manager });
    await use.submit(inquiry, { name: "Lena Fresh" });
    expect(ofType(await myWork(bed.as.manager), "inquiry")).toContain("Lena Fresh");
    expect(ofType(await myWork(bed.as.director), "inquiry")).not.toContain("Lena Fresh");

    const lead = await use.latestLead(bed.as.director, inquiry);
    await use.call(bed.as.manager, "POST", `/api/inquiries/leads/${lead.id}/status`, {
      status: "contacted",
    });
    expect(ofType(await myWork(bed.as.manager), "inquiry")).not.toContain("Lena Fresh");
  });

  it("shows posts and new leads on the team's tasks, with who is on them", async () => {
    const postId = await createPost(bed, bed.as.director, {
      title: "Team launch post",
      link: null,
      teammates: [{ userId: bed.ids.manager, inputs: ["link"] }],
    });
    const use = inquiryFixtures(bed.testApp);
    const inquiry = await use.create(bed.as.director, { ownerUserId: bed.ids.manager });
    await use.submit(inquiry, { name: "Team Lead Lina" });
    const team: TeamWork = (
      await bed.f.call(bed.as.director, "GET", "/api/dashboard/team-work")
    ).json();
    const named = (title: string) => team.items.find((item) => item.title === title);
    expect(named("Team launch post")).toMatchObject({
      type: "content",
      postId,
      missing: ["link"],
      people: [{ userId: bed.ids.manager }],
    });
    expect(named("Team Lead Lina")).toMatchObject({
      type: "inquiry",
      status: "todo",
      people: [{ userId: bed.ids.manager }],
    });
  });

  it("leaves out the kinds a person may not open", async () => {
    const manager = await bed.f.staff("account_manager", "Dashboard Manager");
    await createPost(bed, bed.as.director, {
      title: "Campaign post",
      clientId: null,
      publishNow: true,
      teammates: [{ userId: manager.id }],
    });
    const use = inquiryFixtures(bed.testApp);
    const inquiry = await use.create(bed.as.director, { ownerUserId: manager.id });
    await use.submit(inquiry, { name: "Campaign lead" });

    async function expectTasks(posts: string[], leads: string[]) {
      const work = await myWork(manager.cookie);
      expect(ofType(work, "content")).toEqual(posts);
      expect(ofType(work, "inquiry")).toEqual(leads);
    }

    await expectTasks(["Campaign post"], ["Campaign lead"]);
    try {
      await bed.f.grant(manager.id, "pages.content", false);
      await expectTasks([], ["Campaign lead"]);
      await bed.f.grant(manager.id, "inquiries.read", false);
      await expectTasks([], []);
      await bed.f.grant(manager.id, "pages.content", true);
      await expectTasks(["Campaign post"], []);
    } finally {
      await bed.f.grant(manager.id, "pages.content", true);
      await bed.f.grant(manager.id, "inquiries.read", true);
    }
    await expectTasks(["Campaign post"], ["Campaign lead"]);
  });
});
