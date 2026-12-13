import { brandingSchema, type Branding, type LogoVariant } from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

const BRANDING = "/settings/branding";

export const brandingApi = {
  branding: (): Promise<Branding> => request(brandingSchema, BRANDING),
  uploadLogo: (variant: LogoVariant, file: File): Promise<Branding> => {
    const body = new FormData();
    body.append("logo", file);
    return request(brandingSchema, `${BRANDING}/logo/${variant}`, { method: "PUT", body });
  },
  removeLogo: (variant: LogoVariant): Promise<Branding> =>
    request(brandingSchema, `${BRANDING}/logo/${variant}`, send("DELETE")),
  setColor: (color: string | null): Promise<Branding> =>
    request(brandingSchema, `${BRANDING}/color`, send("PUT", { color })),
};

export const brandingQuery = queryOptions({
  queryKey: ["settings", "branding"],
  queryFn: brandingApi.branding,
});
