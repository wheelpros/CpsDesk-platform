import type { DemoRequest, SentDemo } from "@cpsdesk/contracts";
import { useState } from "react";
import { CreateDemoDialog } from "./create-demo-dialog";
import { MadeLinkDialog } from "./made-link-dialog";

interface CreateDemoProps {
  request?: DemoRequest;
  /** With the request as the server now holds it. */
  onSent?: (request: DemoRequest) => void;
  onClose: () => void;
}

/** The form, then the link it made. */
export function CreateDemo({ request, onSent, onClose }: CreateDemoProps) {
  const [made, setMade] = useState<SentDemo>();
  if (made) return <MadeLinkDialog made={made} answers={Boolean(request)} onClose={onClose} />;
  return (
    <CreateDemoDialog
      request={request}
      onMade={(demo) => {
        setMade(demo);
        onSent?.(demo.request);
      }}
      onClose={onClose}
    />
  );
}
