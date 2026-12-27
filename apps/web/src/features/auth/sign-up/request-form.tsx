import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Building2, Mail, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { Trans, useTranslation } from "react-i18next";
import { z } from "zod";
import { cn } from "@/shared/lib/cn";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { emailField } from "../fields";
import { plainField, plainForm, plainSubmit } from "../plain-form";

const requestForm = z.object({
  name: z.string().trim().min(1, "auth.nameRequired").max(150, "auth.nameTooLong"),
  email: emailField,
  company: z.string().trim().min(1, "auth.companyRequired").max(150, "auth.nameTooLong"),
});
export type RequestFields = z.infer<typeof requestForm>;

interface RequestFormProps {
  name?: string;
  /** The email Google vouched for: shown, not asked. */
  confirmedEmail?: string;
  isSending: boolean;
  onSend: (fields: RequestFields) => void;
}

/** What a client tells the team when asking for an account. */
export function RequestForm({ name = "", confirmedEmail, isSending, onSend }: RequestFormProps) {
  const { t } = useTranslation();
  const form = useForm<RequestFields>({
    resolver: zodResolver(requestForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { name, email: confirmedEmail ?? "", company: "" },
  });
  const { errors } = form.formState;
  const submit = form.handleSubmit((fields) => !isSending && onSend(fields));
  const field = (key: keyof RequestFields) => ({
    ...form.register(key, { onChange: () => form.clearErrors(key) }),
  });
  const errorOf = (key: keyof RequestFields) => errors[key] && t(errors[key].message!);

  return (
    <form onSubmit={submit} noValidate className={cn(plainForm, "[&_label]:tracking-[0.4px]")}>
      {confirmedEmail && (
        <p className="text-sm leading-normal text-ink-muted">
          <Trans
            i18nKey="auth.signInWith"
            values={{ email: confirmedEmail }}
            components={{ email: <span dir="ltr" className="font-bold break-all text-ink" /> }}
          />
        </p>
      )}
      <FormField label={t("auth.fullName")} error={errorOf("name")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            size="lg"
            icon={User}
            className={plainField}
            autoComplete="name"
            dir="auto"
            required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("name")}
          />
        )}
      </FormField>
      {!confirmedEmail && (
        <FormField label={t("auth.workEmail")} error={errorOf("email")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              size="lg"
              icon={Mail}
              className={plainField}
              type="email"
              autoComplete="email"
              inputMode="email"
              dir="ltr"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("email")}
            />
          )}
        </FormField>
      )}
      <FormField label={t("auth.companyName")} error={errorOf("company")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            size="lg"
            icon={Building2}
            className={plainField}
            autoComplete="organization"
            dir="auto"
            required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("company")}
          />
        )}
      </FormField>
      <Button type="submit" size="lg" className={plainSubmit} aria-busy={isSending}>
        {isSending ? (
          t("auth.sendingRequest")
        ) : (
          <>
            {t("auth.signUpAction")}
            <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
          </>
        )}
      </Button>
    </form>
  );
}

export function requestFailureKey(error: Error): string {
  if (!(error instanceof ApiRequestError)) return "errors.network";
  if (error.status === 429) return "auth.tooManyAttempts";
  return "errors.saveFailed";
}
