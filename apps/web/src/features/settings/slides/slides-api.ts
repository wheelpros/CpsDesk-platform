import {
  loginSlideListSchema,
  loginSlideSchema,
  type LoginSlide,
  type LoginSlideList,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const SLIDES = "/settings/slides";
const nothing = z.null();

export interface SlideFields {
  title: string;
  subtitle: string;
}

export const slidesApi = {
  list: (): Promise<LoginSlideList> => request(loginSlideListSchema, SLIDES),
  add: ({ title, subtitle }: SlideFields, image: File): Promise<LoginSlide> => {
    // The API reads the text fields before the picture.
    const body = new FormData();
    body.append("title", title);
    body.append("subtitle", subtitle);
    body.append("image", image);
    return request(loginSlideSchema, SLIDES, { method: "POST", body });
  },
  update: (id: string, input: SlideFields & { hidden: boolean }): Promise<LoginSlide> =>
    request(loginSlideSchema, `${SLIDES}/${id}`, send("PUT", input)),
  remove: (id: string): Promise<null> => request(nothing, `${SLIDES}/${id}`, send("DELETE")),
  reorder: (ids: string[]): Promise<LoginSlideList> =>
    request(loginSlideListSchema, `${SLIDES}/order`, send("PUT", { ids })),
};

export const slidesQuery = queryOptions({
  queryKey: ["settings", "slides"],
  queryFn: slidesApi.list,
});
