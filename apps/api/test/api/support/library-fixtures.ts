/* Shared helpers for the library tests: uploading, listing and looking up. */
import sharp from "sharp";
import type { LibraryFile, TeamAudience } from "@cpsdesk/contracts";
import { multipartFile } from "./multipart";
import { hostOf, originOf, type TestApp } from "./test-app";

export const PDF = Buffer.from("%PDF-1.7\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF");

export const png = () =>
  sharp({ create: { width: 64, height: 32, channels: 3, background: "#cc3300" } })
    .png()
    .toBuffer();

export const PRIVATE: TeamAudience = { access: "none", userIds: [] };
export const EVERYONE: TeamAudience = { access: "everyone", userIds: [] };
export const people = (...userIds: string[]): TeamAudience => ({ access: "people", userIds });

interface UploadInput {
  name?: string;
  content?: Buffer;
  team?: TeamAudience;
  folderId?: string | null;
  options?: string;
}

/** Uploads to the Files library as a browser's form would: options first, then the file. */
export function uploader(testApp: TestApp, subdomain = "acme") {
  const send = (cookie: string, input: UploadInput = {}) => {
    const { payload, contentType } = multipartFile(
      "file",
      { name: input.name ?? "brief.pdf", type: "text/html", content: input.content ?? PDF },
      {
        options:
          input.options ??
          JSON.stringify({ folderId: input.folderId ?? null, team: input.team ?? PRIVATE }),
      },
    );
    return testApp.app.inject({
      method: "POST",
      url: "/api/library/files",
      payload,
      headers: {
        host: hostOf(subdomain),
        origin: originOf(subdomain),
        cookie,
        "content-type": contentType,
      },
    });
  };
  const upload = async (cookie: string, input: UploadInput = {}): Promise<LibraryFile> => {
    const res = await send(cookie, input);
    if (res.statusCode !== 201) throw new Error(`upload failed: ${res.statusCode} ${res.body}`);
    return res.json();
  };
  return { send, upload };
}
