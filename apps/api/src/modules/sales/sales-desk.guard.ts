import { Inject, Injectable, type CanActivate } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config";
import { notFound } from "../../core/http/not-found";

/** The sales desk's routes. On any other server there is no such page. */
@Injectable()
export class SalesDeskGuard implements CanActivate {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  canActivate(): boolean {
    if (!this.config.SALES_DESK) throw notFound();
    return true;
  }
}
