import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import sharp from "sharp";
import { multipartFile } from "./multipart";
import { hostOf, originOf } from "./test-app";

const wideLogo = () =>
  sharp({ create: { width: 1200, height: 600, channels: 3, background: "#0f4c5c" } })
    .png()
    .toBuffer();

/** Sends the signed-in owner's company logo: a wide picture unless the test brings its own bytes. */
export async function uploadLogo(
  app: NestFastifyApplication,
  cookie: string,
  content?: Buffer,
  subdomain = "acme",
) {
  const body = multipartFile("logo", {
    name: "logo.png",
    type: "image/png",
    content: content ?? (await wideLogo()),
  });
  return app.inject({
    method: "PUT",
    url: "/api/me/company/logo",
    payload: body.payload,
    headers: {
      host: hostOf(subdomain),
      origin: originOf(subdomain),
      cookie,
      "content-type": body.contentType,
    },
  });
}
