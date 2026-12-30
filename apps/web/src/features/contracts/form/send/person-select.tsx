import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

interface PersonSelectProps {
  label: string;
  people: readonly { id: string; name: string; jobTitle: string | null }[];
  value: string | undefined;
  onChange: (id: string) => void;
  /** The person looking, marked as "you". */
  viewerId: string;
}

/** Who signs for one side, by name and position. */
export function PersonSelect({ label, people, value, onChange, viewerId }: PersonSelectProps) {
  const { t } = useTranslation();
  return (
    <FormField label={label}>
      {({ id }) => (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id={id} className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {people.map((person) => {
              const note = person.id === viewerId ? t("contracts.form.send.you") : person.jobTitle;
              return (
                <SelectItem key={person.id} value={person.id}>
                  <bdi>{person.name}</bdi>
                  {note && (
                    <>
                      {" · "}
                      <bdi>{note}</bdi>
                    </>
                  )}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
