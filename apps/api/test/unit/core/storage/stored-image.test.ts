import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { toStoredImage } from "../../../../src/core/storage/image/stored-image";

const png = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#336699" } })
    .withMetadata({ exif: { IFD0: { Copyright: "secret" } } })
    .png()
    .toBuffer();

describe("toStoredImage", () => {
  it("re-encodes as WebP, keeping proportions and dropping metadata", async () => {
    const image = await toStoredImage(await png(400, 200));
    const meta = await sharp(image.content).metadata();
    expect(image.contentType).toBe("image/webp");
    expect([meta.format, meta.width, meta.height, meta.exif]).toEqual([
      "webp",
      400,
      200,
      undefined,
    ]);
  });

  it("shrinks an oversized picture to 2000px on its longest side", async () => {
    const meta = await sharp((await toStoredImage(await png(4000, 1000))).content).metadata();
    expect([meta.width, meta.height]).toEqual([2000, 500]);
  });

  it("refuses bytes that aren't a JPG, PNG or WebP", async () => {
    await expect(toStoredImage(Buffer.from("GIF89a...."))).rejects.toThrow(/JPG, PNG or WEBP/);
  });
});
