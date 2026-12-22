import { useTranslation } from "react-i18next";

interface RequireEstimateProps {
  checked: boolean;
  onChange: (required: boolean) => void;
  disabled: boolean;
}

/** Whether someone must say how long their part will take before they start it. */
export function RequireEstimate({ checked, onChange, disabled }: RequireEstimateProps) {
  const { t } = useTranslation();
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {t("estimates.require")}
    </label>
  );
}
