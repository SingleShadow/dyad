import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "react-i18next";
import { SETTING_IDS } from "@/lib/settingsSearchIndex";

export function RunTypeScriptForWholeProjectSwitch() {
  const { t } = useTranslation("settings");
  const { settings, updateSettings } = useSettings();

  return (
    <div id={SETTING_IDS.runTypeScriptForWholeProject} className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Switch
          id="run-typescript-for-whole-project"
          aria-label={t("switches.runTypeScriptWholeProject")}
          checked={!!settings?.runTypeScriptForWholeProject}
          onCheckedChange={(checked) => {
            void updateSettings({ runTypeScriptForWholeProject: checked });
          }}
        />
        <Label htmlFor="run-typescript-for-whole-project">
          {t("switches.runTypeScriptWholeProject")}
        </Label>
      </div>
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {t("switches.runTypeScriptWholeProjectDescription")}
      </p>
    </div>
  );
}
