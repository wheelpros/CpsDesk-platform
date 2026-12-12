import { DEPARTMENT_NAME_MAX_LENGTH } from "@cpsdesk/contracts";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { departmentsApi } from "./departments-api";
import { useDepartmentChange } from "./use-department-change";

export function AddDepartmentForm() {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const create = useDepartmentChange(departmentsApi.create, (department) => {
    toast.success(t("settings.departments.added", { name: isolate(department.name) }));
    setName("");
  });
  return (
    <form
      noValidate
      className="grid gap-2 border-b border-line px-4 py-4 tablet:px-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) create.mutate(name);
      }}
    >
      <label htmlFor="new-department" className="text-sm font-semibold">
        {t("settings.departments.newLabel")}
      </label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="new-department"
          dir="auto"
          value={name}
          maxLength={DEPARTMENT_NAME_MAX_LENGTH}
          placeholder={t("settings.departments.newPlaceholder")}
          onChange={(event) => {
            setName(event.target.value);
            create.reset();
          }}
          className="min-w-0 flex-1 basis-56"
          aria-invalid={create.isError || undefined}
          aria-describedby={create.isError ? "new-department-error" : undefined}
        />
        <Button
          type="submit"
          disabled={!name.trim() || create.isPending}
          aria-busy={create.isPending}
        >
          <Plus aria-hidden />
          {t("settings.departments.add")}
        </Button>
      </div>
      {create.isError && (
        <p id="new-department-error" role="alert" className="text-[13px] text-danger">
          {errorMessage(create.error, t, { 409: "settings.departments.taken" })}
        </p>
      )}
    </form>
  );
}
