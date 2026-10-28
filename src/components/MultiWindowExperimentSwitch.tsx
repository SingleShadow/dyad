import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "react-i18next";

export function MultiWindowExperimentSwitch() {
  const { t } = useTranslation("settings");
  const { settings, updateSettings } = useSettings();

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Switch
          id="enable-multi-window"
          aria-label={t("switches.multiWindow")}
          checked={!!settings?.enableMultiWindow}
          onCheckedChange={(checked) => {
            void updateSettings({ enableMultiWindow: checked });
          }}
        />
        <Label htmlFor="enable-multi-window">{t("switches.multiWindow")}</Label>
      </div>
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {t("switches.multiWindowDescription")}
      </p>
    </div>
  );
}
