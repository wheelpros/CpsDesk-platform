import {
  CONTENT_CAPTION_TEXT_MAX_LENGTH,
  CONTENT_FILE_LIMIT,
  CONTENT_IMAGE_LIMIT,
  CONTENT_LINK_MAX_LENGTH,
  CONTENT_PLATFORM_MAX_LENGTH,
  CONTENT_SHAPES,
  CONTENT_TITLE_MAX_LENGTH,
  CONTENT_TYPES,
  type ContentOptions,
  type StaffPost,
} from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import type { PostFormValues } from "./post-form-schema";
import { Segmented } from "./segmented";
import { StepHeading } from "./step-heading";

interface PostStepProps {
  form: UseFormReturn<PostFormValues>;
  options: ContentOptions;
  post?: StaffPost;
  images: FileChanges;
  onImages: (changes: FileChanges) => void;
  clientFiles: FileChanges;
  onClientFiles: (changes: FileChanges) => void;
  onClient: (clientId: string) => void;
  disabled: boolean;
}

/** Step one, everything the client will see: who it is for, what it is, its words and pictures. */
export function PostStep(props: PostStepProps) {
  const { form, options, post, disabled } = props;
  const { t } = useTranslation();
  const { errors } = form.formState;
  const errorOf = (name: "title" | "link" | "platform") => errors[name] && t(errors[name].message!);
  const field = (name: "title" | "link" | "platform") =>
    form.register(name, { onChange: () => form.clearErrors(name) });
  const clientId = form.watch("clientId");
  const clientName = clientId
    ? options.clients.find((client) => client.id === clientId)?.name
    : t("content.form.publicClient");
  const clientChoices = [
    ...(options.can.publish
      ? [{ value: "", label: t("content.form.publicClient"), hint: t("content.form.publicHint") }]
      : []),
    ...options.clients.map((client) => ({ value: client.id, label: client.name })),
  ];

  return (
    <div className="grid gap-4.5">
      <StepHeading step="post" />
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <div className="grid gap-4.5 tablet:grid-cols-2">
          <FormField label={t("content.form.client")} hint={t("content.form.clientHint")}>
            {({ id }) => (
              <Combobox
                id={id}
                label={t("content.form.client")}
                placeholder={clientName ?? t("content.form.pickClient")}
                searchPlaceholder={t("content.filters.searchClients")}
                emptyText={t("content.filters.noClients")}
                options={clientChoices}
                onSelect={(option) => props.onClient(option.value)}
                disabled={disabled}
                className="w-full font-bold"
              />
            )}
          </FormField>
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
          <FormField
            label={t("content.form.platform")}
            error={errorOf("platform")}
            hint={t("content.form.platformHint")}
          >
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
            {["Instagram", "Facebook", "TikTok", "LinkedIn", "X", "YouTube", "Snapchat"].map(
              (platform) => (
                <option key={platform} value={platform} />
              ),
            )}
          </datalist>
        </div>
        <Controller
          control={form.control}
          name="shape"
          render={({ field: shape }) => (
            <Segmented
              label={t("content.form.shape")}
              value={shape.value}
              onChange={shape.onChange}
              options={CONTENT_SHAPES.map((value) => ({
                value,
                label: t(`content.shape.${value}`),
              }))}
            />
          )}
        />
        <Controller
          control={form.control}
          name="caption"
          render={({ field: caption }) => (
            <div className="grid gap-2">
              <span id="post-caption-label" className="text-[13px]">
                {t("content.form.caption")}
              </span>
              <RichTextEditor
                value={caption.value}
                onChange={caption.onChange}
                labelId="post-caption-label"
                maxText={CONTENT_CAPTION_TEXT_MAX_LENGTH}
              />
            </div>
          )}
        />
        <FormField
          label={t("content.form.link")}
          error={errorOf("link")}
          hint={t("content.form.linkHint")}
        >
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              type="url"
              dir="ltr"
              maxLength={CONTENT_LINK_MAX_LENGTH}
              placeholder="https://"
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("link")}
            />
          )}
        </FormField>
      </Card>
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <FilesBlock title={t("content.form.images")} hint={t("content.form.imagesHint")}>
          <FilesField
            uploadLabel={t("projects.files.addImages")}
            hint={t("projects.files.imageHint")}
            accepts="images"
            limit={CONTENT_IMAGE_LIMIT}
            existing={post?.images ?? []}
            changes={props.images}
            onChange={props.onImages}
            disabled={disabled}
          />
        </FilesBlock>
        <FilesBlock title={t("content.form.clientFiles")} hint={t("content.form.clientFilesHint")}>
          <FilesField
            uploadLabel={t("projects.files.addClientFiles")}
            hint={t("projects.files.documentHint")}
            accepts="documents"
            limit={CONTENT_FILE_LIMIT}
            existing={post?.clientFiles ?? []}
            changes={props.clientFiles}
            onChange={props.onClientFiles}
            disabled={disabled}
          />
        </FilesBlock>
      </Card>
    </div>
  );
}

export function FilesBlock({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="text-[13px] font-bold">{title}</h3>
        <p className="text-xs text-ink-muted">{hint}</p>
      </div>
      {children}
    </div>
  );
}
