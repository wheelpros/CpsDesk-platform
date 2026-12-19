import { FORM_QUESTION_TYPES, type FormQuestionType } from "@cpsdesk/contracts";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "@/shared/ui/sonner";
import { Switch } from "@/shared/ui/switch";
import { useBuilderContext } from "../builder-context";
import type { DraftQuestion } from "../draft/draft";
import { changeQuestion, moveToSection, sectionOf } from "../draft/draft-edits";

/** What the answer is, whether it must be given, and which section the question sits in. */
export function QuestionSettings({ question }: { question: DraftQuestion }) {
  const { t } = useTranslation();
  const { draft, update, sectioned, audience } = useBuilderContext();
  const requiredId = useId();
  const change = (next: Partial<DraftQuestion>) =>
    update(changeQuestion(draft, question.key, next));
  return (
    <div className="grid items-end gap-3 tablet:grid-cols-2">
      <Setting
        label={t("forms.builder.answerType")}
        value={question.type}
        options={FORM_QUESTION_TYPES.map((type) => [type, t(`forms.type.${type}`)])}
        onChange={(type) => change({ type: type as FormQuestionType })}
      />
      {question.type === "checklist" && (
        <Setting
          label={t(audience === "client" ? "forms.builder.clientChooses" : "teamForms.choices")}
          value={question.single ? "one" : "several"}
          options={[
            ["several", t("forms.builder.several")],
            ["one", t("forms.builder.one")],
          ]}
          onChange={(value) => change({ single: value === "one" })}
        />
      )}
      {sectioned && <SectionSetting question={question} />}
      <label
        htmlFor={requiredId}
        className="flex min-h-11.5 items-center justify-between gap-3 text-sm font-bold tablet:min-h-10 tablet:justify-start"
      >
        {t("forms.question.required")}
        <Switch
          id={requiredId}
          checked={question.required}
          onCheckedChange={(required) => change({ required })}
        />
      </label>
    </div>
  );
}

function SectionSetting({ question }: { question: DraftQuestion }) {
  const { t } = useTranslation();
  const { draft, update, stayIn } = useBuilderContext();
  const title = (name: string) => name || t("forms.builder.untitledSection");
  const move = (key: string) => {
    update(moveToSection(draft, question.key, key));
    stayIn(key);
    const name = draft.sections.find((section) => section.key === key)?.title ?? "";
    toast.success(t("forms.toast.moved", { section: isolate(title(name)) }));
  };
  return (
    <Setting
      label={t("forms.builder.section")}
      value={sectionOf(draft, question.key)?.key ?? ""}
      options={draft.sections.map((section, i) => [
        section.key,
        `${i + 1}. ${isolate(title(section.title))}`,
      ])}
      onChange={move}
    />
  );
}

interface SettingProps {
  label: string;
  value: string;
  options: readonly (readonly [value: string, label: string])[];
  onChange: (value: string) => void;
}

function Setting({ label, value, options, onChange }: SettingProps) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-[13px] font-bold">
        {label}
      </label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="h-12 bg-surface text-base tablet:h-10 tablet:text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([option, text]) => (
            <SelectItem key={option} value={option}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
