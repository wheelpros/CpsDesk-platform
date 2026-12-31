import { Trash2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { toast } from "@/shared/ui/sonner";

interface RemovableSectionProps {
  title: string;
  onRemove: () => void;
  children: ReactNode;
}

/** A section the person added, open to write in and easy to take out again. */
export function RemovableSection({ title, onRemove, children }: RemovableSectionProps) {
  const { t } = useTranslation();
  const id = useId();
  function remove() {
    onRemove();
    toast.warning(t("contracts.form.more.removed", { title: isolate(title) }));
  }
  return (
    <Card aria-labelledby={id}>
      <CardHeader className="items-center py-3.5">
        <CardTitle id={id} className="text-[16px]">
          <bdi>{title}</bdi>
        </CardTitle>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={remove}
          aria-label={t("contracts.form.more.removeNamed", { title: isolate(title) })}
        >
          <Trash2 aria-hidden />
          {t("contracts.form.more.remove")}
        </Button>
      </CardHeader>
      <div className="grid gap-5 px-4 py-5 tablet:px-6">{children}</div>
    </Card>
  );
}
