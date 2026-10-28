import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "react-i18next";

export function ClaudeCodeSubscriptionExperimentSwitch() {
  const { t } = useTranslation("settings");
  const { settings, updateSettings } = useSettings();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Switch
          id="enable-claude-code-subscription"
          aria-label={t("switches.claudeCodeSubscription")}
          checked={!!settings?.enableClaudeCodeSubscription}
          onCheckedChange={(checked) => {
            void updateSettings({ enableClaudeCodeSubscription: checked });
          }}
        />
        <Label htmlFor="enable-claude-code-subscription">
          {t("switches.claudeCodeSubscription")}
        </Label>
      </div>
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {t("switches.claudeCodeSubscriptionDescription")}
      </p>
    </div>
  );
}
