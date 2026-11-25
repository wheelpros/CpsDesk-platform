import { useQuery } from "@tanstack/react-query";
import { useParams, useSearch } from "@tanstack/react-router";
import { useSignedInUser } from "@/features/auth/use-session";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { formClientsQuery, formQuery } from "../forms-queries";
import { blankDraft, copyOf, draftOf } from "./draft/draft";
import { FormBuilder } from "./form-builder";

/** A new form, or the copy of one being sent again. */
export function NewFormPage() {
  const { from } = useSearch({ from: "/app/forms/new" });
  return <BuilderLoader key={from ?? "new"} formId={from} purpose="create" />;
}

export function EditFormPage() {
  const { id } = useParams({ from: "/app/forms/$id/edit" });
  return <BuilderLoader key={id} formId={id} purpose="edit" />;
}

interface BuilderLoaderProps {
  formId?: string;
  purpose: "create" | "edit";
}

/** The builder appears once everything it needs has loaded, never as a form that can't be sent. */
function BuilderLoader({ formId, purpose }: BuilderLoaderProps) {
  const user = useSignedInUser();
  const isStaff = user.kind === "staff";
  const clients = useQuery({ ...formClientsQuery, enabled: isStaff });
  const form = useQuery({ ...formQuery(formId ?? ""), enabled: isStaff && Boolean(formId) });
  if (!isStaff) return <LoadFailure status={403} />;
  const failed = clients.error ?? (formId ? form.error : null);
  if (failed) return <LoadFailure error={failed} />;
  if (!clients.data || (formId && !form.data)) return <Skeleton className="h-96 rounded-panel" />;
  const allowed = !form.data || (purpose === "edit" ? form.data.can.edit : form.data.can.sendAgain);
  if (!allowed) return <LoadFailure status={403} />;

  if (purpose === "edit" && form.data) {
    return (
      <FormBuilder
        clients={clients.data.items}
        editing={form.data}
        initial={draftOf(form.data)}
        what={form.data.id}
      />
    );
  }
  return (
    <FormBuilder
      clients={clients.data.items}
      initial={form.data ? copyOf(form.data) : blankDraft()}
      what={form.data ? `again-${form.data.id}` : "new"}
    />
  );
}
