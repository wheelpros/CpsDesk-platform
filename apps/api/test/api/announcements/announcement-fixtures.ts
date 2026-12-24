import sharp from "sharp";
import { multipartFile } from "../support/multipart";
import { hostOf, originOf, type TestApp } from "../support/test-app";

export const announcement = (extra: object = {}) => ({
  audience: "clients",
  everyone: true,
  title: "Office closed on 25 December",
  body: "Our office will be closed.\nMeetings move to the 28th.",
  eventDate: "2026-12-25",
  email: false,
  ...extra,
});

/** Uploads a small picture to an announcement address, as a browser at Acme would. */
export async function putPicture({ app }: TestApp, cookie: string, url: string) {
  const content = await sharp({
    create: { width: 40, height: 20, channels: 3, background: "#0055aa" },
  })
    .png()
    .toBuffer();
  const { payload, contentType } = multipartFile("image", {
    name: "notice.png",
    type: "image/png",
    content,
  });
  return app.inject({
    method: "PUT",
    url,
    payload,
    headers: {
      host: hostOf("acme"),
      origin: originOf("acme"),
      cookie,
      "content-type": contentType,
    },
  });
}
