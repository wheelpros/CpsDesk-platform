import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/shared/ui/skeleton";
import { FILES } from "../files-queries";

async function readText(url: string): Promise<string> {
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) throw new Error(response.statusText);
  return response.text();
}

/** The start of a text file, as plain text whatever is in it. */
export function TextPreview({ url, name }: { url: string; name: string }) {
  const { t } = useTranslation();
  const text = useQuery({ queryKey: [...FILES, "text", url], queryFn: () => readText(url) });
  if (text.isPending) return <Skeleton className="h-60" />;
  if (text.isError) {
    return (
      <p role="alert" className="text-[13px] text-danger">
        {t("files.preview.failed")}
      </p>
    );
  }
  return (
    <div
      role="region"
      aria-label={name}
      tabIndex={0}
      className="max-h-[60dvh] overflow-auto rounded-control bg-field p-4 text-[13px] whitespace-pre-wrap wrap-anywhere"
    >
      {text.data.split("\n").map((line, index) => (
        <div key={index}>
          <bdi>{line || " "}</bdi>
        </div>
      ))}
    </div>
  );
}
