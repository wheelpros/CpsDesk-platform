import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { multipartFile } from "../support/multipart";
import { hostOf, originOf } from "../support/test-app";
import { call, createOwn, ok, open, reportsTestbed } from "./reports-testbed";

const bed = reportsTestbed();

const PDF = { name: "notes.pdf", type: "application/pdf", content: Buffer.from("%PDF-1.7 notes") };

function upload(cookie: string, id: string, file: Parameters<typeof multipartFile>[1] = PDF) {
  const { payload, contentType } = multipartFile("file", file);
  return bed.testApp.app.inject({
    method: "POST",
    url: `/api/activity-reports/${id}/files`,
    payload,
    headers: {
      host: hostOf("acme"),
      origin: originOf("acme"),
      cookie,
      "content-type": contentType,
    },
  });
}

describe("a report's files", () => {
  it("take documents and pictures by their bytes, and open only to who sees the report", async () => {
    const id = await createOwn(bed, bed.as.manager);
    const content = await sharp({
      create: { width: 8, height: 8, channels: 3, background: "#336699" },
    })
      .png()
      .toBuffer();
    expect((await upload(bed.as.manager, id)).statusCode).toBe(201);
    const picture = await upload(bed.as.manager, id, {
      name: "desk.png",
      type: "image/png",
      content,
    });
    const [pdf, image] = picture.json().files;
    expect(image).toMatchObject({ name: "desk.webp", contentType: "image/webp" });
    const fake = { name: "run.pdf", type: "application/pdf", content: Buffer.from("MZ\0\0") };
    expect((await upload(bed.as.manager, id, fake)).statusCode).toBe(415);

    const path = `/files/${pdf.id}`;
    const mine = await call(bed, bed.as.manager, "GET", path);
    expect(mine.headers["content-disposition"]).toMatch(/^attachment/);
    expect((await call(bed, bed.as.superAdmin, "GET", path)).statusCode).toBe(404);
    await ok(bed, bed.as.manager, "POST", `/${id}/send`);
    expect((await call(bed, bed.as.superAdmin, "GET", path)).statusCode).toBe(200);
    expect((await call(bed, bed.as.admin, "GET", path)).statusCode).toBe(404);
  });

  it("can be removed until the report is sent, and only added to after", async () => {
    const id = await createOwn(bed, bed.as.manager);
    const [first] = (await upload(bed.as.manager, id)).json().files;
    const removed = await ok(bed, bed.as.manager, "DELETE", `/${id}/files/${first.id}`);
    expect(removed.files).toEqual([]);
    const [kept] = (await upload(bed.as.manager, id)).json().files;
    await ok(bed, bed.as.manager, "POST", `/${id}/send`);
    const late = await call(bed, bed.as.manager, "DELETE", `/${id}/files/${kept.id}`);
    expect(late.statusCode).toBe(409);
    expect((await upload(bed.as.manager, id)).statusCode).toBe(201);
    expect((await upload(bed.as.superAdmin, id)).statusCode).toBe(403);
  });

  it("stop at five, even when uploads race", async () => {
    const id = await createOwn(bed, bed.as.manager);
    const answers = await Promise.all(Array.from({ length: 7 }, () => upload(bed.as.manager, id)));
    expect(answers.filter((res) => res.statusCode === 201)).toHaveLength(5);
    expect(answers.filter((res) => res.statusCode === 409)).toHaveLength(2);
    expect((await open(bed, bed.as.manager, id)).files).toHaveLength(5);
  });
});
