import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post as HttpPost,
  Put,
  Query,
} from "@nestjs/common";
import {
  confirmDeleteSchema,
  contentListQuerySchema,
  contentTeamQuerySchema,
  createPostSchema,
  myPostNoteSchema,
  myPostStatusSchema,
  updatePostSchema,
  type ContentListQuery,
  type ContentOptions,
  type ContentPage,
  type ContentTeamOptions,
  type ContentTeamQuery,
  type CreatePost,
  type CreatedPost,
  type MyPostNote,
  type MyPostStatus,
  type Post,
  type UpdatePost,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { PostsService } from "./posts.service";

/** Staff and clients share these routes; each gets their own shape. */
@Controller("content")
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(contentListQuerySchema)) query: ContentListQuery,
  ): Promise<ContentPage> {
    return this.posts.page(agency.id, session.user, query);
  }

  /** The clients the viewer writes for, and what they may do. */
  @Get("options")
  options(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<ContentOptions> {
    return this.posts.options(agency.id, session.user);
  }

  /** Who may be put on a post for this client. */
  @Get("team-options")
  teamOptions(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(contentTeamQuerySchema)) query: ContentTeamQuery,
  ): Promise<ContentTeamOptions> {
    return this.posts.teamOptions(agency.id, session.user, query.client);
  }

  @HttpPost()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(createPostSchema)) input: CreatePost,
    @CurrentActor() actor: Actor,
  ): Promise<CreatedPost> {
    return this.posts.create(agency.id, session.user, input, actor);
  }

  @Get(":id")
  get(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<Post> {
    return this.posts.get(agency.id, session.user, id);
  }

  @Patch(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updatePostSchema)) input: UpdatePost,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.posts.update(agency.id, session.user, id, input, actor);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(confirmDeleteSchema)) _confirm: unknown,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    await this.posts.delete(agency.id, session.user, id, actor);
  }

  @Put(":id/my-status")
  setMyStatus(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(myPostStatusSchema)) input: MyPostStatus,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.posts.setOwn(agency.id, session.user, id, input, actor);
  }

  @Put(":id/my-note")
  setMyNote(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(myPostNoteSchema)) input: MyPostNote,
    @CurrentActor() actor: Actor,
  ): Promise<Post> {
    return this.posts.setOwn(agency.id, session.user, id, input, actor);
  }
}
