import type { MadeDemoLink } from "@cpsdesk/contracts";
import { useState } from "react";
import { CreateDemoDialog } from "./create-demo-dialog";
import { MadeLinkDialog } from "./made-link-dialog";

/** The form, then the link it made. */
export function CreateDemo({ onClose }: { onClose: () => void }) {
  const [made, setMade] = useState<MadeDemoLink>();
  return made ? (
    <MadeLinkDialog made={made} onClose={onClose} />
  ) : (
    <CreateDemoDialog onMade={setMade} onClose={onClose} />
  );
}
