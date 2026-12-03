import type { StaffPost } from "@cpsdesk/contracts";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { useFormatDate } from "@/shared/lib/dates";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { FileList } from "@/shared/ui/file-list";
import { PictureGrid } from "@/shared/ui/lightbox";
import { OwnNote, OwnStatusSelect, WorkStatusPill } from "./own-part";

/** What only the agency sees: who works on it, how far each is, the brief and team files. */
export function TeamPart({ post }: { post: StaffPost }) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  const formatDate = useFormatDate();
  return (
    <section aria-labelledby="post-team" className="grid gap-4 rounded-control bg-canvas p-3.5">
      <h3 id="post-team" className="flex items-center gap-1.5 text-[13px] font-bold">
        <Lock className="size-3.5" aria-hidden />
        {t("content.details.teamOnly")}
      </h3>
      <dl className="grid grid-cols-2 gap-3 text-[13px] tablet:grid-cols-3">
        <Fact label={t("content.form.priority")}>{t(`content.priority.${post.priority}`)}</Fact>
        <Fact label={t("content.form.dueDate")}>
          {post.dueDate ? formatDate(post.dueDate) : "—"}
        </Fact>
        <Fact label={t("content.details.author")}>
          {post.author ? <bdi>{post.author}</bdi> : "—"}
        </Fact>
      </dl>
      {post.notes && (
        <div className="grid gap-1 text-[13px]">
          <span className="text-ink-muted">{t("content.form.notes")}</span>
          <p className="whitespace-pre-line">
            <bdi>{post.notes}</bdi>
          </p>
        </div>
      )}
      <div className="grid gap-2">
        <span className="text-[13px] text-ink-muted">{t("content.form.people")}</span>
        {post.teammates.length === 0 ? (
          <p className="text-[13px] text-ink-muted">{t("content.details.noPeople")}</p>
        ) : (
          <ul className="grid gap-2">
            {post.teammates.map((person) => {
              const mine = person.id === me.id && post.can.setOwnStatus;
              return (
                <li key={person.id} className="grid gap-2 rounded-control bg-surface px-3 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="size-8">
                      {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
                      <AvatarFallback>{initialOf(person.name)}</AvatarFallback>
                    </Avatar>
                    <div className="grid min-w-0 flex-1">
                      <bdi className="truncate text-[13px] font-bold">{person.name}</bdi>
                      {person.role && (
                        <span className="text-xs text-ink-muted">{t(`roles.${person.role}`)}</span>
                      )}
                    </div>
                    {mine ? (
                      <OwnStatusSelect postId={post.id} status={person.status} />
                    ) : (
                      <WorkStatusPill status={person.status} />
                    )}
                  </div>
                  {mine ? (
                    <OwnNote postId={post.id} note={person.workNote} />
                  ) : (
                    person.workNote && (
                      <p className="text-[13px] whitespace-pre-line text-ink-muted">
                        <bdi>{person.workNote}</bdi>
                      </p>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {post.teamImages.length > 0 && (
        <PictureGrid pictures={post.teamImages} label={t("content.details.teamImages")} />
      )}
      {post.teamFiles.length > 0 && (
        <div className="grid gap-2">
          <span className="text-[13px] text-ink-muted">{t("content.form.teamFiles")}</span>
          <FileList files={post.teamFiles} empty="" />
        </div>
      )}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}
