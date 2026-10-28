import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "react-i18next";

export function TestRunInPreviewSwitch() {
  const { t } = useTranslation("settings");
  const { settings, updateSettings } = useSettings();

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Switch
          id="enable-test-run-in-preview"
          aria-label={t("switches.testRunInPreview")}
          checked={!!settings?.enableTestRunInPreview}
          // Until settings load the switch reads `false` whatever the stored
          // value is, so a click here would send the *opposite* of what the
          // user sees the moment the query resolves.
          disabled={!settings}
          onCheckedChange={(checked) => {
            // The mutation surfaces its own error toast; swallowing the
            // rejection here keeps it from becoming an unhandled rejection.
            void updateSettings({ enableTestRunInPreview: checked }).catch(
              () => {},
            );
          }}
        />
        <Label htmlFor="enable-test-run-in-preview">
          {t("switches.testRunInPreview")}
        </Label>
      </div>
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {t("switches.testRunInPreviewDescription1")}
      </p>
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {t("switches.testRunInPreviewDescription2")}
      </p>
    </div>
  );
}
