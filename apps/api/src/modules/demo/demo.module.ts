import { Module } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { DemoController } from "./demo.controller";
import { DemoLanguageInterceptor } from "./demo-language.interceptor";
import { DemoRepository } from "./demo.repository";
import { DemoService } from "./demo.service";

@Module({
  controllers: [DemoController],
  providers: [
    DemoService,
    DemoRepository,
    { provide: APP_INTERCEPTOR, useClass: DemoLanguageInterceptor },
  ],
})
export class DemoModule {}
