import type { AccessScope } from "@cpsdesk/contracts";
import { Search, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AREA_LABEL } from "@/features/connected-apps/access-areas";
import { isolate } from "@/shared/lib/bidi";
import { Accordion } from "@/shared/ui/accordion";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/shared/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { AreaGroup } from "./area-group";
import { audienceOf, groupAreas, groupOf, type Audience } from "./area-groups";

interface AreaPickerProps {
  app: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The audiences the Director has switched on; each gets a tab. */
  audiences: Audience[];
  available: readonly AccessScope[];
  chosen: readonly AccessScope[];
  disabled: boolean;
  onChange: (chosen: AccessScope[]) => void;
}

/** The areas one app may be given, by module, in a panel from the far side. */
export function AreaPicker(props: AreaPickerProps) {
  const { app, open, onOpenChange, audiences, available, chosen, disabled, onChange } = props;
  const { t } = useTranslation();
  const [tab, setTab] = useState<Audience>("staff");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const audience = audiences.includes(tab) ? tab : (audiences[0] ?? "staff");
  const needle = query.trim().toLocaleLowerCase();
  const matches = (scope: AccessScope) =>
    [t(AREA_LABEL[scope]), t(`connectedApps.director.picker.groups.${groupOf(scope)}`)].some(
      (text) => text.toLocaleLowerCase().includes(needle),
    );
  const groups = groupAreas(available, audience, needle ? matches : undefined);
  const set = (areas: readonly AccessScope[], on: boolean) =>
    onChange(available.filter((scope) => (areas.includes(scope) ? on : chosen.includes(scope))));
  const count = (of: Audience) => {
    const areas = available.filter((scope) => audienceOf(scope) === of);
    return t("connectedApps.director.picker.count", {
      allowed: areas.filter((scope) => chosen.includes(scope)).length,
      total: areas.length,
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="end"
        className="w-[min(34rem,100%)]"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <Tabs
          value={audience}
          onValueChange={(value) => setTab(value as Audience)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <header className="grid gap-3 border-b border-line px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="grid gap-1">
                <SheetTitle className="text-lg font-bold text-ink">
                  {t("connectedApps.director.canView", { app: isolate(app) })}
                </SheetTitle>
                <p className="text-xs text-ink-muted">{t("connectedApps.director.areasHint")}</p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onOpenChange(false)}
                aria-label={t("shared.close")}
              >
                <X aria-hidden />
              </Button>
            </div>
            {audiences.length > 1 && (
              <TabsList className="w-full">
                {audiences.map((of) => (
                  <TabsTrigger key={of} value={of} className="flex-1">
                    {t(`connectedApps.director.${of}Areas`)}
                    <span className="font-normal tabular-nums">{count(of)}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            )}
            <Input
              type="search"
              icon={Search}
              dir="auto"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("connectedApps.director.picker.search")}
              aria-label={t("connectedApps.director.picker.search")}
            />
          </header>
          <Body tabbed={audiences.length > 1} value={audience}>
            {groups.length ? (
              <Accordion
                type="multiple"
                value={needle ? groups.map(({ group }) => group) : expanded}
                onValueChange={(value) => {
                  if (!needle) setExpanded(value);
                }}
              >
                {groups.map((group) => (
                  <AreaGroup
                    key={group.group}
                    {...group}
                    chosen={chosen}
                    disabled={disabled}
                    onChange={set}
                  />
                ))}
              </Accordion>
            ) : (
              <p className="py-8 text-center text-sm text-ink-muted">
                {t("connectedApps.director.picker.noMatch")}
              </p>
            )}
          </Body>
        </Tabs>
        <footer className="flex justify-between gap-2 border-t border-line px-5 py-3.5">
          <Button
            variant="ghost"
            disabled={disabled || !chosen.some((scope) => audienceOf(scope) === audience)}
            onClick={() =>
              set(
                available.filter((scope) => audienceOf(scope) === audience),
                false,
              )
            }
          >
            {t("connectedApps.director.picker.clear")}
          </Button>
          <Button onClick={() => onOpenChange(false)}>
            {t("connectedApps.director.picker.done")}
          </Button>
        </footer>
      </SheetContent>
    </Sheet>
  );
}

interface BodyProps {
  tabbed: boolean;
  value: Audience;
  children: ReactNode;
}

/** The scrolling list; the panel of the chosen tab when there are tabs. */
function Body({ tabbed, value, children }: BodyProps) {
  const className = "min-h-0 flex-1 overflow-y-auto px-5 py-1";
  return tabbed ? (
    <TabsContent value={value} className={className} tabIndex={0}>
      {children}
    </TabsContent>
  ) : (
    <div className={className} tabIndex={0}>
      {children}
    </div>
  );
}
