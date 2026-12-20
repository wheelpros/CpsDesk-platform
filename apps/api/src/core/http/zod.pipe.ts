import { BadRequestException, type PipeTransform } from "@nestjs/common";
import type { z } from "zod";

/** Validates a body or query against a contract schema: @Body(new ZodPipe(schema)). */
export class ZodPipe<T extends z.ZodType> implements PipeTransform<unknown, z.infer<T>> {
  constructor(
    private readonly schema: T,
    private readonly onInvalid?: () => Error,
  ) {}

  transform(value: unknown): z.infer<T> {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      if (this.onInvalid) throw this.onInvalid();
      const issue = parsed.error.issues[0];
      throw new BadRequestException(
        issue ? `${issue.path.join(".") || "body"}: ${issue.message}` : "Invalid body",
      );
    }
    return parsed.data;
  }
}
