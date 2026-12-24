import {
  CONTENT_PLATFORM_MAX_LENGTH,
  CONTENT_TITLE_MAX_LENGTH,
  CONTENT_TYPES,
  type ContentOptions,
} from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Combobox } from "@/shared/ui/combobox";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { PUBLIC_POST, type PostFormValues } from "../../model/post-form-schema";

const PLATFORMS = ["Instagram", "Facebook", "TikTok", "LinkedIn", "X", "YouTube", "Snapchat"];

interface PostDetailsFieldsProps {
  form: UseFormReturn<PostFormValues>;
  options: ContentOptions;
  /** A client was asked about the post or sees it, so it stays with them. */
  clientLocked: boolean;
  onClient: (clientId: string) => void;
  disabled: boolean;
}

/** Who the post is for, its title, type and platform. */
export function PostDetailsFields(props: PostDetailsFieldsProps) {
  const { form, disabled } = props;
  const { t } = useTranslation();
  const { errors } = form.formState;
  const errorOf = (name: "title" | "platform") => errors[name] && t(errors[name].message!);
  const field = (name: "title" | "platform") =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  return (
    <div className="grid gap-4.5 tablet:grid-cols-2">
      <ClientField {...props} />
      <FormField label={t("content.form.title")} error={errorOf("title")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            maxLength={CONTENT_TITLE_MAX_LENGTH}
            aria-required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("title")}
          />
        )}
      </FormField>
      <Controller
        control={form.control}
        name="type"
        render={({ field: type }) => (
          <FormField label={t("content.form.type")}>
            {({ id }) => (
              <Select value={type.value} onValueChange={type.onChange} disabled={disabled}>
                <SelectTrigger id={id} className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONTENT_TYPES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t(`content.type.${value}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>
        )}
      />
      <FormField label={t("content.form.platform")} error={errorOf("platform")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            maxLength={CONTENT_PLATFORM_MAX_LENGTH}
            list="content-platforms"
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("platform")}
          />
        )}
      </FormField>
      <datalist id="content-platforms">
        {PLATFORMS.map((platform) => (
          <option key={platform} value={platform} />
        ))}
      </datalist>
    </div>
  );
}

/** The client picker. Publishers may also choose a public post, which every client sees. */
function ClientField(props: PostDetailsFieldsProps) {
  const { form, options, clientLocked, onClient, disabled } = props;
  const { t } = useTranslation();
  const clientId = form.watch("clientId");
  const error = form.formState.errors.clientId?.message;
  const chosen =
    clientId === PUBLIC_POST
      ? t("content.form.publicClient")
      : options.clients.find((client) => client.id === clientId)?.name;
  const choices = [
    ...(options.can.publish
      ? [
          {
            value: PUBLIC_POST,
            label: t("content.form.publicClient"),
            hint: t("content.form.publicHint"),
          },
        ]
      : []),
    ...options.clients.map((client) => ({ value: client.id, label: client.name })),
  ];
  return (
    <FormField
      label={t("content.form.client")}
      error={error && t(error)}
      hint={clientLocked ? t("content.form.clientLocked") : undefined}
    >
      {({ id, describedBy, isInvalid }) => (
        <Combobox
          id={id}
          label={t("content.form.client")}
          placeholder={chosen ?? t("content.form.pickClient")}
          searchPlaceholder={t("content.filters.searchClients")}
          emptyText={t("content.filters.noClients")}
          options={choices}
          onSelect={(option) => {
            form.clearErrors("clientId");
            onClient(option.value);
          }}
          disabled={disabled || clientLocked}
          describedBy={describedBy}
          invalid={isInvalid}
          required
          className={cn("w-full", chosen && "font-bold text-ink")}
        />
      )}
    </FormField>
  );
}
