import { DEPARTMENT_NAME_MAX_LENGTH, type Department } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { departmentsApi } from "./departments-api";
import { useDepartmentChange } from "./use-department-change";

interface RenameDepartmentDialogProps {
  department: Department;
  onClose: () => void;
}

export function RenameDepartmentDialog({ department, onClose }: RenameDepartmentDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(department.name);
  const rename = useDepartmentChange(
    (next: string) => departmentsApi.rename(department.id, next),
    (next) => {
      toast.success(t("settings.departments.renamed", { name: isolate(next.name) }));
      onClose();
    },
  );
  const unchanged = name.trim() === department.name;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t("shared.close")}>
        <DialogHeader>
          <DialogTitle>{t("settings.departments.renameTitle")}</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim() && !unchanged) rename.mutate(name);
          }}
        >
          <FormField
            label={t("settings.departments.nameLabel")}
            error={
              rename.isError
                ? errorMessage(rename.error, t, { 409: "settings.departments.taken" })
                : undefined
            }
          >
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                value={name}
                maxLength={DEPARTMENT_NAME_MAX_LENGTH}
                onChange={(event) => {
                  setName(event.target.value);
                  rename.reset();
                }}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
              />
            )}
          </FormField>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              {t("shared.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={!name.trim() || unchanged || rename.isPending}
              aria-busy={rename.isPending}
            >
              {t("settings.departments.saveName")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
