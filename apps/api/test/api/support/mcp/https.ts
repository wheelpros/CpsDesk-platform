import { execFileSync } from "node:child_process";
import { request } from "node:https";
import { existsSync } from "node:fs";
import { issuer } from "./oauth/issuer";

export function certificate() {
  const gitOpenSSL = "C:/Program Files/Git/usr/bin/openssl.exe";
  const pem = execFileSync(
    existsSync(gitOpenSSL) ? gitOpenSSL : "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "ec",
      "-pkeyopt",
      "ec_paramgen_curve:prime256v1",
      "-nodes",
      "-days",
      "1",
      "-subj",
      "/CN=acme.cpsdesk.test",
      "-addext",
      "subjectAltName=DNS:*.cpsdesk.test",
      "-keyout",
      "-",
      "-out",
      "-",
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  return { key: pem, cert: pem.slice(pem.indexOf("-----BEGIN CERTIFICATE")) };
}

export function localFetch(port: number, ca: string) {
  return async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(input, issuer);
    const headers = new Headers(init.headers);
    headers.set("host", url.host);
    return new Promise<Response>((resolve, reject) => {
      const req = request(
        {
          host: "127.0.0.1",
          port,
          servername: url.hostname,
          ca,
          path: url.pathname + url.search,
          method: init.method ?? "GET",
          headers: Object.fromEntries(headers),
          signal: init.signal ?? undefined,
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (chunk) => chunks.push(chunk));
          res.on("error", reject);
          res.on("end", () =>
            resolve(
              new Response(chunks.length ? Buffer.concat(chunks) : null, {
                status: res.statusCode!,
                headers: res.rawHeaders.reduce<[string, string][]>((pairs, key, i) => {
                  if (i % 2 === 0) pairs.push([key, res.rawHeaders[i + 1]!]);
                  return pairs;
                }, []),
              }),
            ),
          );
        },
      );
      req.on("error", reject);
      req.end(init.body?.toString());
    });
  };
}
