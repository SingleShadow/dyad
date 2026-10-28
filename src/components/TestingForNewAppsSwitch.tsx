import { useSettings } from "@/hooks/useSettings";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "react-i18next";

export function TestingForNewAppsSwitch() {
  const { t } = useTranslation("settings");
  const { settings, updateSettings } = useSettings();
  const enabled = settings?.enableTestingForNewApps ?? false;
  return (
    <div className="flex items-center space-x-2">
      <Switch
        id="enable-testing-for-new-apps"
        aria-label={t("switches.testingForNewApps")}
        checked={enabled}
        onCheckedChange={(checked) => {
          updateSettings({ enableTestingForNewApps: checked });
        }}
      />
      <Label htmlFor="enable-testing-for-new-apps">
        {t("switches.testingForNewApps")}
      </Label>
    </div>
  );
}
