import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/shared/ui/button";

export interface RowPosition {
  index: number;
  count: number;
}

interface MoveButtonsProps {
  position: RowPosition;
  /** A move is being saved, so the next one waits. */
  moving: boolean;
  labels: { up: string; down: string };
  onMove: (step: -1 | 1) => void;
}

/** Moves a row one place up or down its list. */
export function MoveButtons({ position, moving, labels, onMove }: MoveButtonsProps) {
  const { index, count } = position;
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        disabled={moving || index === 0}
        onClick={() => onMove(-1)}
        aria-label={labels.up}
        title={labels.up}
      >
        <ArrowUp aria-hidden />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        disabled={moving || index === count - 1}
        onClick={() => onMove(1)}
        aria-label={labels.down}
        title={labels.down}
      >
        <ArrowDown aria-hidden />
      </Button>
    </>
  );
}
