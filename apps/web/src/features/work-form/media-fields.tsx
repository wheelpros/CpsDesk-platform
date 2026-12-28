import { UploadField, type UploadList } from "./fields/upload-field";

interface MediaFieldsProps {
  images: UploadList & {
    /** How many it holds, where the two sides differ. */
    limit?: number;
  };
  files: UploadList;
  /** How many each side holds, unless it sets its own. */
  limit: number;
  disabled: boolean;
}

/** Pictures and documents for one audience, side by side on wide screens. */
export function MediaFields({ images, files, limit, disabled }: MediaFieldsProps) {
  const shared = { limit, disabled };
  return (
    <div className="grid gap-4.5 wide:grid-cols-2 wide:gap-6">
      <UploadField {...shared} {...images} accepts="images" />
      <UploadField {...shared} {...files} accepts="documents" />
    </div>
  );
}
