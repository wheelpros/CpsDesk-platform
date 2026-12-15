import { Module } from "@nestjs/common";
import { MessagesModule } from "../messages/messages.module";
import { ChatPresenceHook } from "../messages/live/chat-presence.hook";
import { ActiveAgenciesRepository } from "./active-agencies.repository";
import { ActiveStreams } from "./active-streams";
import { LIVE_STREAM_HOOKS, type LiveStreamHook } from "./live-stream-hooks";
import { LiveController } from "./live.controller";
import { LiveStreamService } from "./live-stream.service";

@Module({
  imports: [MessagesModule],
  controllers: [LiveController],
  providers: [
    LiveStreamService,
    ActiveStreams,
    ActiveAgenciesRepository,
    {
      provide: LIVE_STREAM_HOOKS,
      inject: [ChatPresenceHook],
      useFactory: (...hooks: LiveStreamHook[]) => hooks,
    },
  ],
})
export class LiveModule {}
