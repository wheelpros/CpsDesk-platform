import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { CreateDemo } from "./create-demo";

/** In the navbar, for someone who didn't use the website's form. */
export function NewDemoButton() {
  const { t } = useTranslation();
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} className="max-tablet:px-3">
        <Plus aria-hidden />
        <span className="max-tablet:sr-only">{t("sales.demos.new")}</span>
      </Button>
      {isOpen && <CreateDemo onClose={() => setOpen(false)} />}
    </>
  );
}
