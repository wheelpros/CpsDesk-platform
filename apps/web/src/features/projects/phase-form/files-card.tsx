import type { StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import type { PhaseFileKind } from "../projects-api";
import { FilesField, type FileChanges } from "./files-field";
import { FormCard } from "./form-card";

interface FilesCardProps {
  phase?: StaffPhase;
  files: Record<PhaseFileKind, FileChanges>;
  onFiles: (kind: PhaseFileKind) => (changes: FileChanges) => void;
  disabled: boolean;
}

/** The team's own files and pictures, one tab each. The client never sees them. */
export function FilesCard({ phase, files, onFiles, disabled }: FilesCardProps) {
  const { t } = useTranslation();
  const count = (kind: "team" | "gallery", existing: readonly { id: string }[]) =>
    existing.filter((file) => !files[kind].remove.includes(file.id)).length +
    files[kind].add.length;
  return (
    <FormCard id="phase-files" title={t("projects.phaseForm.filesAndGalleries")}>
      <Tabs defaultValue="team">
        <TabsList aria-label={t("projects.phaseForm.filesAndGalleries")} className="mb-4">
          <TabsTrigger value="team">
            {t("projects.phaseForm.filesTab")}
            <span className="rounded-full bg-brand-soft px-1.5 text-[11px] tabular-nums">
              {count("team", phase?.teamFiles ?? [])}
            </span>
          </TabsTrigger>
          <TabsTrigger value="gallery">
            {t("projects.phaseForm.gallery")}
            <span className="rounded-full bg-brand-soft px-1.5 text-[11px] tabular-nums">
              {count("gallery", phase?.gallery ?? [])}
            </span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="team" forceMount className="data-[state=inactive]:hidden">
          <FilesField
            uploadLabel={t("projects.files.addTeamFiles")}
            hint={t("projects.files.documentHint")}
            accepts="documents"
            existing={phase?.teamFiles ?? []}
            changes={files.team}
            onChange={onFiles("team")}
            disabled={disabled}
          />
        </TabsContent>
        <TabsContent value="gallery" forceMount className="data-[state=inactive]:hidden">
          <FilesField
            uploadLabel={t("projects.files.addGalleryImages")}
            hint={t("projects.files.imageHint")}
            accepts="images"
            existing={phase?.gallery ?? []}
            changes={files.gallery}
            onChange={onFiles("gallery")}
            disabled={disabled}
          />
        </TabsContent>
      </Tabs>
    </FormCard>
  );
}
