import type { LucideIcon } from "lucide-react";

/** Something a pop-up lets the person do, whichever way its buttons are laid out. */
export interface PopupAction {
  key: string;
  label: string;
  /** Where room is tight, such as under an icon on a phone. */
  shortLabel?: string;
  icon: LucideIcon;
  tone?: "danger";
  pending?: boolean;
  /** A file to download, for an action that is a link. */
  href?: string;
  onSelect?: () => void;
}

/** Spoken in full, and always with the word on screen so voice control can find it. */
export function spokenLabel({ label, shortLabel }: PopupAction): string {
  if (!shortLabel || label.toLowerCase().includes(shortLabel.toLowerCase())) return label;
  return `${shortLabel}: ${label}`;
}
