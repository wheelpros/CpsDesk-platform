import { Module } from "@nestjs/common";
import { SHELL_COUNT_SOURCES } from "./shell-counts";
import { ShellController } from "./shell.controller";
import { ShellService } from "./shell.service";

@Module({
  controllers: [ShellController],
  providers: [
    ShellService,
    // No module with a menu badge is rebuilt yet; each adds its source here when it lands.
    { provide: SHELL_COUNT_SOURCES, useValue: [] },
  ],
})
export class ShellModule {}
