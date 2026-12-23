import type { FormQuestionType } from "@cpsdesk/contracts";
import type { CSSProperties, ReactNode } from "react";
import type { CollectionView } from "@/shared/ui/view-switch";
import { FormCard } from "./form-card";
import { FormRow } from "./form-row";

/** A form as a card or a row draws it, whoever is looking. */
export interface ListedForm {
  id: string;
  title: string;
  questionCount: number;
  firstQuestions: readonly { type: FormQuestionType; prompt: string }[];
  answered: boolean;
  tint: CSSProperties;
  /** The line under the title on a card, and on a row. */
  cardNote: ReactNode;
  rowNote: ReactNode;
  /** How long it has been there, or when it was answered. */
  time: string;
  pill: ReactNode;
  /** The three dots, beside the button that opens the form and never inside it. */
  menu?: ReactNode;
}

interface FormCollectionProps {
  forms: readonly ListedForm[];
  view: CollectionView;
  label: string;
  onOpen: (id: string) => void;
}

export function FormCollection({ forms, view, label, onOpen }: FormCollectionProps) {
  if (view === "list") {
    return (
      <ul
        aria-label={label}
        className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface"
      >
        {forms.map((form) => (
          <li key={form.id} className="flex items-center hover:bg-nav-hover">
            <FormRow form={form} onOpen={() => onOpen(form.id)} />
            {form.menu && <div className="shrink-0 pe-1.5 tablet:pe-3">{form.menu}</div>}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-2 gap-x-3 gap-y-4.5 tablet:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] tablet:gap-x-4 tablet:gap-y-5.5"
    >
      {forms.map((form) => (
        <li key={form.id} className="relative min-w-0">
          <FormCard form={form} onOpen={() => onOpen(form.id)} />
          {form.menu && (
            <div className="absolute end-0 -bottom-1 tablet:bottom-0.5">{form.menu}</div>
          )}
        </li>
      ))}
    </ul>
  );
}
