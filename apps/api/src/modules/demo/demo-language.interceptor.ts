import {
  Inject,
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from "@nestjs/common";
import type { FastifyReply } from "fastify";
import { map, type Observable } from "rxjs";
import { APP_CONFIG, type AppConfig } from "../../config";
import { apiRequestOf } from "../../core/http/api-request";
import { demoLanguageOf, inDemoLanguage } from "./demo-language";

/**
 * Demo sites only: the sample data is stored in one language, and every reply
 * shows it in the visitor's, so no page mixes Arabic and English.
 */
@Injectable()
export class DemoLanguageInterceptor implements NestInterceptor {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (!this.config.DEMO_MODE || context.getType() !== "http") return next.handle();
    varyOnLanguage(context.switchToHttp().getResponse<FastifyReply>());
    const language = demoLanguageOf(apiRequestOf(context).headers["accept-language"]);
    if (!language) return next.handle();
    return next.handle().pipe(map((body) => inDemoLanguage(body, language)));
  }
}

/** The same address answers differently per language, so caches must keep them apart. */
function varyOnLanguage(reply: FastifyReply) {
  const current = reply.getHeader("vary");
  reply.header("vary", current ? `${String(current)}, Accept-Language` : "Accept-Language");
}
