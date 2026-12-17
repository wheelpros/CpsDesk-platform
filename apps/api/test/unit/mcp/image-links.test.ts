import { EventEmitter } from "node:events";
import { IncomingMessage } from "node:http";
import { Socket } from "node:net";
import { beforeEach, expect, it, vi } from "vitest";
import sharp from "sharp";
import { ImageLinks } from "../../../src/core/storage/image/image-links";
import { directImageUrl } from "../../../src/core/storage/image/share-link";
import { toStoredImage } from "../../../src/core/storage/image/stored-image";

const { lookup, get } = vi.hoisted(() => ({ lookup: vi.fn(), get: vi.fn() }));
vi.mock("node:dns/promises", () => ({ lookup }));
vi.mock("node:https", () => ({ get }));
const url = "https://cdn.example.com/photo.jpg?key=fixture";
const links = new ImageLinks();
const prepare = (address = url, limit = 1024, signal = new AbortController().signal) =>
  links.prepare({ url: address, limit, convert: toStoredImage }, signal);

function respond(body: Buffer, headers: Record<string, string> = {}, status = 200) {
  get.mockImplementationOnce(() => {
    const request = Object.assign(new EventEmitter(), { destroy: vi.fn() });
    const response = new IncomingMessage(new Socket());
    response.statusCode = status;
    response.complete = true;
    response.headers = headers;
    response.push(body);
    response.push(null);
    queueMicrotask(() => request.emit("response", response));
    return request;
  });
}
const redirect = (location: string) => respond(Buffer.alloc(0), { location }, 302);

beforeEach(() => {
  get.mockReset();
  lookup.mockReset().mockResolvedValue([{ family: 4, address: "1.1.1.1" }]);
});

it.each([
  "http://cdn.example.com/x",
  "https://name:pass@cdn.example.com/x",
  "https://127.0.0.1/",
  "https://[::1]/",
  "https://[::ffff:127.0.0.1]",
  "https://169.254.169.254",
  "https://cdn.example.com:444/a",
  "file:///tmp/picture",
  "bad link",
])("rejects an unsafe link before connecting: %s", async (link) => {
  await expect(prepare(link)).rejects.toThrow("Image unavailable");
  expect(get).not.toHaveBeenCalled();
});

it("rejects a mixed DNS answer and checks the same host again after redirect", async () => {
  lookup.mockResolvedValueOnce([{ family: 4, address: "1.1.1.1" }]).mockResolvedValueOnce([
    { family: 4, address: "1.1.1.1" },
    { family: 4, address: "10.0.0.1" },
  ]);
  redirect("/new");
  await expect(prepare()).rejects.toThrow("Image unavailable");
  expect(lookup).toHaveBeenCalledTimes(2);
  expect(get).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith(
    expect.objectContaining({
      hostname: "1.1.1.1",
      servername: "cdn.example.com",
      agent: false,
      rejectUnauthorized: true,
      path: "/photo.jpg?key=fixture",
      headers: expect.objectContaining({ host: "cdn.example.com" }),
    }),
  );
});

it.each(["http://other.example.com/x", "https://user@other.example.com", "//192.168.0.1/x"])(
  "refuses redirect to %s",
  async (location) => {
    redirect(location);
    await expect(prepare()).rejects.toThrow();
    expect(get).toHaveBeenCalledTimes(1);
  },
);

it("follows up to three redirects, sniffs the bytes and uses the page conversion", async () => {
  const png = await sharp({ create: { width: 4, height: 2, channels: 3, background: "blue" } })
    .png()
    .toBuffer();
  redirect("/one");
  redirect("https://other.example.com/two");
  redirect("three");
  respond(png, { "content-type": "application/octet-stream" });
  const image = await prepare(url, png.length);
  expect(await sharp(image.content).metadata()).toMatchObject({
    format: "webp",
    width: 4,
    height: 2,
  });
  expect(get).toHaveBeenCalledTimes(4);
  expect(get).toHaveBeenLastCalledWith(
    expect.objectContaining({ path: "/three", servername: "other.example.com" }),
  );
});

it("stops before a fourth redirect", async () => {
  for (let i = 0; i < 4; i++) redirect("/" + i);
  await expect(prepare()).rejects.toThrow();
  expect(get).toHaveBeenCalledTimes(4);
});
it("rejects spoofed formats, encoded bodies and oversized responses with or without a length", async () => {
  respond(Buffer.from("<html>"), { "content-type": "image/png" });
  await expect(prepare()).rejects.toThrow("Image unavailable");
  respond(Buffer.alloc(5), { "content-encoding": "gzip" });
  await expect(prepare()).rejects.toThrow("Image unavailable");
  respond(Buffer.alloc(1), { "content-length": "1025" });
  await expect(prepare()).rejects.toMatchObject({ status: 413 });
  respond(Buffer.alloc(1025));
  await expect(prepare()).rejects.toMatchObject({ status: 413 });
});
it("stops waiting on stalled DNS when the caller cancels", async () => {
  const parent = new AbortController();
  lookup.mockImplementationOnce(() => new Promise(() => {}));
  const pending = prepare(url, 1024, parent.signal);
  parent.abort();
  await expect(pending).rejects.toThrow();
  expect(get).not.toHaveBeenCalled();
});

it("keeps the original 15 second deadline when a redirect stalls", async () => {
  const deadline = new AbortController();
  const timer = vi.spyOn(AbortSignal, "timeout").mockReturnValue(deadline.signal);
  try {
    redirect("https://other.example.com/slow");
    lookup.mockResolvedValueOnce([{ family: 4, address: "1.1.1.1" }]).mockImplementationOnce(() => {
      deadline.abort();
      return new Promise(() => {});
    });
    await expect(prepare()).rejects.toThrow("Image unavailable");
    expect(timer).toHaveBeenCalledExactlyOnceWith(15_000);
    expect(lookup).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenCalledOnce();
  } finally {
    timer.mockRestore();
  }
});

it("normalizes only actual Drive and Dropbox file shares and keeps access keys", () => {
  expect(directImageUrl("https://drive.google.com/file/d/abc_13/view?resourcekey=key").href).toBe(
    "https://drive.google.com/uc?export=download&id=abc_13&resourcekey=key",
  );
  expect(directImageUrl("https://drive.google.com/open?id=abc").href).toBe(
    "https://drive.google.com/uc?export=download&id=abc",
  );
  expect(directImageUrl("https://www.dropbox.com/scl/fi/id/photo.jpg?rlkey=a&dl=0").href).toBe(
    "https://www.dropbox.com/scl/fi/id/photo.jpg?rlkey=a&raw=1",
  );
  expect(directImageUrl("https://dropbox.com.example.com/s/id/x?dl=0").search).toBe("?dl=0");
});
