import type { WebpImage } from "../../../core/storage/image/reencode-image";
import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import {
  MAX_LOGIN_SLIDES,
  slideTextSchema,
  type SlideText,
  type LoginSlide,
  type LoginSlideList,
  type PublicSlide,
  type UpdateSlide,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
import type { UploadForm } from "../../../core/storage/upload/read-upload";
import { toSlideImage } from "./slide-image";
import { slideImageUrl } from "./slide-url";
import { SlidesRepository, type SlideImageRow, type SlideRow } from "./slides.repository";

/** The pictures beside the sign-in form, which the Director picks and orders. */
@Injectable()
export class SlidesService {
  constructor(private readonly slides: SlidesRepository) {}

  async list(agencyId: string): Promise<LoginSlideList> {
    return { items: (await this.slides.list(agencyId)).map(toSlide) };
  }

  /** Only what visitors are meant to see. */
  async listPublic(agencyId: string): Promise<{ items: PublicSlide[] }> {
    const visible = (await this.slides.list(agencyId)).filter((slide) => !slide.hidden);
    return { items: visible.map(toSlide).map(toPublic) };
  }

  async image(agencyId: string, id: string): Promise<SlideImageRow> {
    const image = isUuid(id) ? await this.slides.image(agencyId, id) : null;
    if (!image) throw notFound();
    return image;
  }

  async add(agencyId: string, upload: UploadForm, actor: Actor): Promise<LoginSlide> {
    const { title, subtitle = null } = upload.fields;
    const text = slideTextSchema.safeParse({ title, subtitle });
    if (!text.success) {
      const issue = text.error.issues[0]!;
      throw new BadRequestException(`${issue.path.join(".")}: ${issue.message}`);
    }
    return this.addImage(agencyId, text.data, await toSlideImage(upload.bytes), actor);
  }

  async addImage(agencyId: string, text: SlideText, image: WebpImage, actor: Actor) {
    const slide = await this.slides.add(agencyId, text, image, MAX_LOGIN_SLIDES, actor);
    if (!slide) {
      throw new ConflictException({
        code: "slides_full",
        message: `You can have up to ${MAX_LOGIN_SLIDES} slides`,
      });
    }
    return toSlide(slide);
  }

  async update(
    agencyId: string,
    id: string,
    input: UpdateSlide,
    actor: Actor,
  ): Promise<LoginSlide> {
    const slide = isUuid(id) ? await this.slides.update(agencyId, id, input, actor) : null;
    if (!slide) throw notFound();
    return toSlide(slide);
  }

  async remove(agencyId: string, id: string, actor: Actor): Promise<void> {
    if (!isUuid(id) || !(await this.slides.remove(agencyId, id, actor))) throw notFound();
  }

  async reorder(agencyId: string, ids: string[], actor: Actor): Promise<LoginSlideList> {
    if (!(await this.slides.reorder(agencyId, ids, actor))) {
      throw new BadRequestException("ids: List every slide once");
    }
    return this.list(agencyId);
  }
}

function toSlide({ sha256, ...slide }: SlideRow): LoginSlide {
  return { ...slide, imageUrl: slideImageUrl(slide.id, sha256) };
}

function toPublic({ hidden: _hidden, ...slide }: LoginSlide): PublicSlide {
  return slide;
}
