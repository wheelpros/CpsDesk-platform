import type { LibraryFolder } from "@cpsdesk/contracts";
import { Check, ChevronDown, Files, Folder, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { recentFolders } from "./folder-lists";

interface FolderPickerProps {
  folders: readonly LibraryFolder[];
  value: string | null;
  onChange: (folderId: string | null) => void;
  /** The choice of no folder: "All files" when filtering, "No folder" when moving. */
  noneLabel: string;
  onCreate?: () => void;
  className?: string;
}

/**
 * A searchable list of folders, the recent ones first, so it works the same
 * with five folders or five hundred.
 */
export function FolderPicker({
  folders,
  value,
  onChange,
  noneLabel,
  onCreate,
  className,
}: FolderPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const chosen = folders.find((folder) => folder.id === value);
  const recent = recentFolders(folders);

  const pick = (folderId: string | null) => {
    setOpen(false);
    onChange(folderId);
  };
  const item = (folder: LibraryFolder, group: string) => (
    <CommandItem
      key={folder.id}
      value={`${group} ${folder.id}`}
      keywords={[folder.name]}
      onSelect={() => pick(folder.id)}
    >
      <Folder className="text-ink-muted" aria-hidden />
      <span className="flex min-w-0 flex-1">
        <bdi className="truncate">{folder.name}</bdi>
      </span>
      {folder.id === value && <Check aria-hidden />}
      <span className="text-xs text-ink-muted tabular-nums">{folder.files}</span>
    </CommandItem>
  );

  return (
    // Modal, so the list scrolls when the picker sits inside a dialog.
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          role="combobox"
          aria-label={t("files.filters.folder")}
          aria-expanded={open}
          className={cn(
            "max-w-64 min-w-0 justify-between",
            chosen && "border-brand bg-brand-soft",
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {chosen ? <Folder aria-hidden /> : <Files aria-hidden />}
            <bdi className="truncate">{chosen?.name ?? noneLabel}</bdi>
          </span>
          <ChevronDown className="opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[calc(100vw-2rem)] p-0">
        <Command filter={byName}>
          <CommandInput
            placeholder={t("files.folders.search")}
            aria-label={t("files.folders.search")}
          />
          <CommandList label={t("files.filters.folder")}>
            <CommandEmpty>{t("files.folders.none")}</CommandEmpty>
            <CommandGroup>
              <CommandItem value="none" keywords={[noneLabel]} onSelect={() => pick(null)}>
                <Files className="text-ink-muted" aria-hidden />
                <span className="flex-1">{noneLabel}</span>
                {value === null && <Check aria-hidden />}
              </CommandItem>
            </CommandGroup>
            {recent.length > 0 && (
              <CommandGroup heading={t("files.folders.recent")}>
                {recent.map((folder) => item(folder, "recent"))}
              </CommandGroup>
            )}
            {folders.length > 0 && (
              <CommandGroup heading={t("files.folders.all", { count: folders.length })}>
                {folders.map((folder) => item(folder, "all"))}
              </CommandGroup>
            )}
          </CommandList>
          {onCreate && (
            <div className="border-t border-line p-1">
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start"
                onClick={() => {
                  setOpen(false);
                  onCreate();
                }}
              >
                <Plus aria-hidden />
                {t("files.folders.create")}
              </Button>
            </div>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** Plain "contains", and a recent folder isn't listed twice in a search. */
function byName(value: string, search: string, keywords?: string[]): number {
  if (value.startsWith("recent ")) return 0;
  return keywords?.some((name) => name.toLowerCase().includes(search.toLowerCase())) ? 1 : 0;
}
