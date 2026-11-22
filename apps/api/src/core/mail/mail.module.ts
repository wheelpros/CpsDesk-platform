import { Global, Module, type DynamicModule } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config";
import { MailService } from "./mail.service";
import { MAILER, SmtpMailer, type Mailer } from "./mailer";

@Global()
@Module({})
export class MailModule {
  static register(mailer?: Mailer): DynamicModule {
    return {
      module: MailModule,
      providers: [
        mailer
          ? { provide: MAILER, useValue: mailer }
          : {
              provide: MAILER,
              useFactory: (config: AppConfig) => new SmtpMailer(config),
              inject: [APP_CONFIG],
            },
        MailService,
      ],
      exports: [MailService],
    };
  }
}
