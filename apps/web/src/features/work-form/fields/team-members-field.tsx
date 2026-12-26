import type { ComponentProps } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { TeamField } from "@/shared/team/team-field";
import type { TeamMember } from "@/shared/team/team-member";

/** The people on a post or a phase. */
export function TeamMembersField(
  props: Omit<ComponentProps<typeof TeamField>, "value" | "onChange">,
) {
  const form = useFormContext<{ teammates: TeamMember[] }>();
  return (
    <Controller
      control={form.control}
      name="teammates"
      render={({ field }) => <TeamField {...props} value={field.value} onChange={field.onChange} />}
    />
  );
}
