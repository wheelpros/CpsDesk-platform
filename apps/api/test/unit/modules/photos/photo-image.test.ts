import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { toProfilePhoto } from "../../../../src/modules/photos/photo-image";

const image = (format: "png" | "jpeg" | "webp" | "gif", width = 900, height = 600) =>
  sharp({ create: { width, height, channels: 3, background: "#336699" } })
    .toFormat(format)
    .toBuffer();

describe("toProfilePhoto", () => {
  it.each(["png", "jpeg", "webp"] as const)(
    "turns a %s into a 512px square WebP",
    async (format) => {
      const photo = await toProfilePhoto(await image(format));
      const meta = await sharp(photo.content).metadata();
      expect(photo.contentType).toBe("image/webp");
      expect(meta).toMatchObject({ format: "webp", width: 512, height: 512 });
    },
  );

  it("drops what the original carried besides pixels", async () => {
    const tagged = await sharp(await image("jpeg"))
      .withMetadata({ exif: { IFD0: { Copyright: "secret" } } })
      .toBuffer();
    const photo = await toProfilePhoto(tagged);
    expect((await sharp(photo.content).metadata()).exif).toBeUndefined();
  });

  it("goes by the bytes, refusing a GIF and anything that isn't an image", async () => {
    await expect(toProfilePhoto(await image("gif"))).rejects.toMatchObject({ status: 415 });
    await expect(toProfilePhoto(Buffer.from("<svg onload=alert(1)>"))).rejects.toMatchObject({
      status: 415,
    });
  });
});
