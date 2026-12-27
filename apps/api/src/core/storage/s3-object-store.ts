import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import {
  CreateBucketCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { AppConfig } from "../../config";
import { contentDisposition } from "./content-disposition";
import type { ObjectStore } from "./object-store";

/** At most this many keys go in one DeleteObjects call, as S3 allows. */
const DELETE_BATCH = 1000;

/**
 * Any S3-compatible store. Path-style addressing, because SeaweedFS and most
 * self-hosted stores don't serve bucket subdomains. The bucket is made on
 * first use if it isn't there yet.
 */
export class S3ObjectStore implements ObjectStore {
  private readonly client: S3Client;
  private readonly bucket: string;
  private ready: Promise<void> | null = null;

  constructor(config: AppConfig) {
    this.bucket = config.S3_BUCKET;
    this.client = new S3Client({
      endpoint: config.S3_ENDPOINT,
      region: config.S3_REGION,
      forcePathStyle: true,
      // Not every S3-compatible store reads the trailing checksums newer SDKs add to streams.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
      credentials: { accessKeyId: config.S3_ACCESS_KEY, secretAccessKey: config.S3_SECRET_KEY },
    });
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.ensureBucket();
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType }),
    );
  }

  async putFile(key: string, path: string, contentType: string): Promise<void> {
    await this.ensureBucket();
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: createReadStream(path),
        ContentLength: (await stat(path)).size,
        ContentType: contentType,
      }),
    );
  }

  async get(key: string): Promise<Buffer | null> {
    const body = await this.bodyOf(key);
    return body ? Buffer.from(await body.transformToByteArray()) : null;
  }

  async stream(key: string, maxBytes?: number): Promise<Readable | null> {
    const body = await this.bodyOf(key, maxBytes ? `bytes=0-${maxBytes - 1}` : undefined);
    return body instanceof Readable ? body : null;
  }

  downloadUrl(key: string, fileName: string, seconds: number): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentDisposition: contentDisposition("attachment", fileName),
        ResponseContentType: "application/octet-stream",
      }),
      { expiresIn: seconds },
    );
  }

  async remove(keys: readonly string[]): Promise<void> {
    for (let start = 0; start < keys.length; start += DELETE_BATCH) {
      const batch = keys.slice(start, start + DELETE_BATCH);
      await this.client.send(
        new DeleteObjectsCommand({
          Bucket: this.bucket,
          Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
        }),
      );
    }
  }

  /** Asks again until the folder is empty: a list holds at most a thousand keys. */
  async removeFolder(folder: string): Promise<void> {
    for (;;) {
      const list = await this.client.send(
        new ListObjectsV2Command({ Bucket: this.bucket, Prefix: folder }),
      );
      const keys = (list.Contents ?? []).flatMap((object) => object.Key ?? []);
      if (!keys.length) return;
      await this.remove(keys);
    }
  }

  private async bodyOf(key: string, range?: string) {
    try {
      const object = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key, Range: range }),
      );
      return object.Body ?? null;
    } catch (error) {
      if (error instanceof NoSuchKey) return null;
      throw error;
    }
  }

  private ensureBucket(): Promise<void> {
    this.ready ??= this.client
      .send(new HeadBucketCommand({ Bucket: this.bucket }))
      .then(
        () => undefined,
        () =>
          this.client.send(new CreateBucketCommand({ Bucket: this.bucket })).then(() => undefined),
      )
      .catch((error: unknown) => {
        this.ready = null;
        throw error;
      });
    return this.ready;
  }
}
