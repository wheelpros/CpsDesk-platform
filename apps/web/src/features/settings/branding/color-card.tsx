import { DEFAULT_BRAND, deriveBrandTheme, isHexColor } from "@cpsdesk/theme";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { brandingApi } from "./branding-api";
import { ColorPreview } from "./color-preview";
import { useBrandingChange } from "./use-branding-change";

/** The brand colour: pick, see it in both themes, save, or go back to the default. */
export function ColorCard({ saved }: { saved: string | null }) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState(saved ?? DEFAULT_BRAND);
  const color = typed.trim().toLowerCase();
  const valid = isHexColor(color);
  const save = useBrandingChange(brandingApi.setColor, () => undefined);

  const submit = (next: string | null) =>
    save.mutate(next, {
      onSuccess: () =>
        next
          ? toast.success(t("settings.branding.color.saved", { color: isolate(next) }))
          : toast.warning(t("settings.branding.color.reset")),
    });

  return (
    <Card aria-labelledby="settings-color">
      <CardHeader>
        <div>
          <CardTitle id="settings-color">{t("settings.branding.color.title")}</CardTitle>
          <CardDescription>{t("settings.branding.color.description")}</CardDescription>
        </div>
      </CardHeader>
      <div className="grid gap-5 px-4 py-5 tablet:grid-cols-[minmax(0,18rem)_1fr] tablet:px-6">
        <div className="grid content-start gap-2">
          <label htmlFor="brand-color" className="text-sm font-semibold">
            {t("settings.branding.color.label")}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={valid ? color : DEFAULT_BRAND}
              onChange={(event) => setTyped(event.target.value)}
              aria-label={t("settings.branding.color.picker")}
              className="size-10 shrink-0 cursor-pointer rounded-control border border-field-line bg-field p-1"
            />
            <Input
              id="brand-color"
              dir="ltr"
              value={typed}
              maxLength={7}
              onChange={(event) => setTyped(event.target.value)}
              aria-invalid={!valid || undefined}
              aria-describedby="brand-color-message"
            />
          </div>
          <p
            id="brand-color-message"
            role={valid ? undefined : "alert"}
            className={valid ? "text-xs text-ink-muted" : "text-[13px] text-danger"}
          >
            {t(valid ? "settings.branding.color.hint" : "settings.branding.color.invalid")}
          </p>
        </div>
        {valid && <ColorPreview theme={deriveBrandTheme(color)} />}
      </div>
      <div className="flex flex-wrap items-center gap-2.5 border-t border-line px-4 py-4 tablet:px-6">
        <Button
          disabled={!valid || color === saved || save.isPending}
          aria-busy={save.isPending}
          onClick={() => submit(color)}
        >
          {t("settings.branding.color.save")}
        </Button>
        {saved && (
          <Button variant="soft" disabled={save.isPending} onClick={() => submit(null)}>
            {t("settings.branding.color.useDefault")}
          </Button>
        )}
        {save.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(save.error, t)}
          </p>
        )}
      </div>
    </Card>
  );
}
