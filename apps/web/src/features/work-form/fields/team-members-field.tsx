import { Controller, useFormContext } from "react-hook-form";
import { TeamField, type TeamFieldProps } from "@/shared/team/team-field";
import type { TeamMember } from "@/shared/team/team-member";

/** The people on a post or a phase. */
export function TeamMembersField<Input extends string>(
  props: Omit<TeamFieldProps<Input>, "value" | "onChange">,
) {
  const form = useFormContext<{ teammates: TeamMember[] }>();
  return (
    <Controller
      control={form.control}
      name="teammates"
      render={({ field }) => (
        // The form's own rules keep each person's inputs to this kind of work's.
        <TeamField<Input>
          {...props}
          value={field.value as TeamMember<Input>[]}
          onChange={field.onChange}
        />
      )}
    />
  );
}
