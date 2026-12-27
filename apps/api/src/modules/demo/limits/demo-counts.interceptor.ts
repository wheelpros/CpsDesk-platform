import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from "@nestjs/common";
import { catchError, from, mergeMap, throwError, type Observable } from "rxjs";
import { apiRequestOf } from "../../../core/http/api-request";
import { DemoCountsService } from "./demo-counts.service";

/**
 * Takes one off what the visitor has left before the change is made, so two
 * requests at once can't share the last one, and gives it back if the change
 * wasn't made after all.
 */
@Injectable()
export class DemoCountsInterceptor implements NestInterceptor {
  constructor(private readonly counts: DemoCountsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const { agency, demoCount } = apiRequestOf(context);
    if (!agency || !demoCount) return next.handle();
    return from(this.counts.take(agency.id, demoCount)).pipe(
      mergeMap(() =>
        next
          .handle()
          .pipe(
            catchError((error: unknown) =>
              from(this.counts.giveBack(agency.id, demoCount)).pipe(
                mergeMap(() => throwError(() => error)),
              ),
            ),
          ),
      ),
    );
  }
}
