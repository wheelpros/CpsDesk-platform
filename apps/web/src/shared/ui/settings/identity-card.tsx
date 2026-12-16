import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { ImageField } from "@/shared/ui/image-field/image-field";
import type { ImageDraft } from "@/shared/ui/image-field/use-image-draft";

interface IdentityCardProps {
  name: string;
  image: ImageDraft;
  kind: "photo" | "logo";
  imageLabels: { add: string; change: string; remove: string };
  isPending: boolean;
  badge?: ReactNode;
  /** A line of facts under the name. */
  children: ReactNode;
  /** Such as the page's tabs, along the card's lower edge. */
  footer?: ReactNode;
}

/** Whose page this is: the image with its controls, the name and a few facts. */
export function IdentityCard({
  name,
  image,
  kind,
  imageLabels,
  isPending,
  badge,
  children,
  footer,
}: IdentityCardProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-6 px-5 pt-6 pb-7 tablet:px-7">
        <ImageField image={image} kind={kind} labels={imageLabels} disabled={isPending} />
        <div className="grid min-w-0 flex-1 basis-56 gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="min-w-0 text-2xl leading-tight font-bold break-words">
              <bdi>{name}</bdi>
            </h2>
            {badge}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted">{children}</div>
          {image.problem ? (
            <p role="alert" className="text-[13px] text-danger">
              {t(image.problem)}
            </p>
          ) : (
            <p className="text-xs text-ink-muted">{t("shared.image.rule")}</p>
          )}
        </div>
      </div>
      {footer}
    </Card>
  );
}

/** One fact with its icon. */
export function IdentityFact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 [&_svg]:size-4 [&_svg]:shrink-0">
      {icon}
      <span className="min-w-0 break-words">{children}</span>
    </span>
  );
}
