import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "react-i18next";
import { isDyadProEnabled } from "@/lib/schemas";

export function ShellExperimentSwitch() {
  const { t } = useTranslation("settings");
  const { settings, updateSettings } = useSettings();
  const isPro = !!settings && isDyadProEnabled(settings);
  return (
    <div className="space-y-1">
      <div className="flex items-center space-x-2">
        <Switch
          id="enable-shell-tool"
          aria-label={t("switches.shellTool")}
          checked={!!settings?.enableShellTool}
          disabled={!isPro}
          onCheckedChange={(checked) =>
            updateSettings({ enableShellTool: checked })
          }
        />
        <Label htmlFor="enable-shell-tool">{t("switches.shellTool")}</Label>
      </div>
      <div className="text-sm text-muted-foreground">
        {t("switches.shellToolDescription")}
      </div>
    </div>
  );
}
