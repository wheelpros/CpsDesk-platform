import type { ContractBlank, ContractText } from "@cpsdesk/contracts";
import { createContext, useContext } from "react";
import type { TextEdit } from "./text-edits";

/** The wording being written, in a contract or in a template. */
export interface TextEditor {
  text: ContractText;
  edit: (change: TextEdit) => void;
  /** What is marked as missing. Empty until the person tries to move on. */
  marked: readonly ContractBlank[];
}

const TextEditorContext = createContext<TextEditor | null>(null);
export const TextEditorProvider = TextEditorContext.Provider;

export function useTextEditor(): TextEditor {
  const editor = useContext(TextEditorContext);
  if (!editor) throw new Error("useTextEditor outside TextEditorProvider");
  return editor;
}
