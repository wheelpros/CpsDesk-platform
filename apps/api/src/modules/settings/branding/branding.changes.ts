import { Injectable } from "@nestjs/common";
import {
  LOGO_MAX_UPLOAD_BYTES,
  MAX_LOGIN_SLIDES,
  SLIDE_IMAGE_MAX_UPLOAD_BYTES,
  type LoginSlide,
} from "@cpsdesk/contracts";
import { change, requireChange } from "../../mcp/changes/change";
import { SlidesService } from "../slides/slides.service";
import { toSlideImage } from "../slides/slide-image";
import { BrandingService } from "./branding.service";
import { toLogoImage } from "./logo-image";

const slideNames = (slides: LoginSlide[]) =>
  Object.fromEntries(slides.map((slide) => [slide.id, slide.title]));

@Injectable()
export class BrandingChanges {
  constructor(
    private readonly branding: BrandingService,
    private readonly slides: SlidesService,
  ) {}
  tools() {
    return [
      change(
        "set_logo",
        "Replace the agency logo for this theme.",
        async ({ agency, actor }, { variant, imageUrl }) => ({
          state: await this.branding.read(agency),
          image: { url: imageUrl, limit: LOGO_MAX_UPLOAD_BYTES, convert: toLogoImage },
          apply: async ({ image }) => {
            requireChange(image);
            await this.branding.saveLogo(agency, variant, image, actor);
            return agency.id;
          },
        }),
      ),
      change(
        "add_login_slide",
        "Add a visible slide to the sign-in page.",
        async ({ agency, actor }, { imageUrl, ...text }) => {
          const state = await this.slides.list(agency.id);
          requireChange(state.items.length < MAX_LOGIN_SLIDES);
          return {
            state,
            image: { url: imageUrl, limit: SLIDE_IMAGE_MAX_UPLOAD_BYTES, convert: toSlideImage },
            apply: async ({ image }) => {
              requireChange(image);
              return (await this.slides.addImage(agency.id, text, image, actor)).id;
            },
          };
        },
      ),
      change(
        "update_login_slide",
        "Change a sign-in slide's text and visibility.",
        async ({ agency, actor }, { id, ...fields }) => {
          const state = await this.slide(agency.id, id);
          return {
            state,
            names: slideNames([state]),
            apply: async () => (await this.slides.update(agency.id, id, fields, actor)).id,
          };
        },
      ),
      change(
        "reorder_login_slides",
        "Set the order of all sign-in slides.",
        async ({ agency, actor }, { ids }) => {
          const state = await this.slides.list(agency.id);
          requireChange(
            state.items.length === ids.length && state.items.every((s) => ids.includes(s.id)),
          );
          return {
            state,
            names: slideNames(state.items),
            apply: async () => {
              await this.slides.reorder(agency.id, ids, actor);
              return agency.id;
            },
          };
        },
      ),
      change(
        "remove_login_slide",
        "Permanently remove a sign-in slide.",
        async ({ agency, actor }, { id }) => {
          const state = await this.slide(agency.id, id);
          return {
            state,
            names: slideNames([state]),
            apply: async () => {
              await this.slides.remove(agency.id, id, actor);
              return id;
            },
          };
        },
      ),
    ];
  }

  private async slide(agencyId: string, id: string) {
    const slide = (await this.slides.list(agencyId)).items.find((s) => s.id === id);
    requireChange(slide);
    return slide;
  }
}
