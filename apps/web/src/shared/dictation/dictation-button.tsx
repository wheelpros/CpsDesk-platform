import { Mic, Square } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/shared/ui/tooltip";

interface DictationButtonProps {
  recording: boolean;
  disabled?: boolean;
  onToggle: () => void;
  className?: string;
}

/** The mic in a text box's top corner, on the side the reading starts. */
export function DictationButton({
  recording,
  disabled,
  onToggle,
  className,
}: DictationButtonProps) {
  const { t } = useTranslation();
  const label = t(recording ? "shared.dictation.stop" : "shared.dictation.start");
  return (
    // Its own provider: text boxes also live on public pages outside the shell's.
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            aria-pressed={recording}
            disabled={disabled}
            // Keeps focus and the caret in the box, so dictation lands where the person was typing.
            onPointerDown={(event) => event.preventDefault()}
            onClick={onToggle}
            className={cn(
              "absolute top-2 start-2 text-ink-muted hover:text-ink",
              recording &&
                "bg-danger-soft text-danger ring-1 ring-danger/40 hover:bg-danger-soft hover:text-danger motion-safe:animate-pulse",
              className,
            )}
          >
            {recording ? <Square className="fill-current" aria-hidden /> : <Mic aria-hidden />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <span className="sr-only" role="status">
        {recording ? t("shared.dictation.listening") : ""}
      </span>
    </TooltipProvider>
  );
}
