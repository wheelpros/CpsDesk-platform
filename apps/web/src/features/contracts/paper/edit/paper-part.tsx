import { Pencil } from "lucide-react";
import { createContext, useContext, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { placeName, type ContractPlace } from "../../form/parts/contract-place";

/** Opens the question a part is written in. Absent wherever the contract is only read. */
export type EditPart = (place: ContractPlace) => void;

const EditPartContext = createContext<EditPart | null>(null);
export const EditPartProvider = EditPartContext.Provider;

interface PaperPartProps {
  place: ContractPlace;
  /** What it is called, where the place alone doesn't say. */
  name?: string;
  children: ReactNode;
}

/** A piece of the contract. In the preview, pressing anywhere on it opens where it is written. */
export function PaperPart({ place, name, children }: PaperPartProps) {
  const { t, i18n } = useTranslation();
  const onEdit = useContext(EditPartContext);
  if (!onEdit) return children;
  return (
    <div className="relative -mx-1.5 grid rounded-lg px-1.5">
      {children}
      <button
        type="button"
        lang={i18n.language}
        aria-label={t("contracts.form.editPart", { name: isolate(name ?? placeName(t, place)) })}
        onClick={() => onEdit(place)}
        className="group absolute inset-0 rounded-lg outline-none hover:bg-brand/8 focus-visible:ring-3 focus-visible:ring-focus/30"
      >
        <Pencil
          aria-hidden
          className="absolute end-1.5 top-1 size-3.5 text-ink-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100"
        />
      </button>
    </div>
  );
}
