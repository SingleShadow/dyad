import { useSettings } from "@/hooks/useSettings";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "react-i18next";

/**
 * Escape hatch for the sandboxed E2E runtime. Stored inverted
 * (`disableSandboxedE2eTests`) so the sandbox stays the default for everyone
 * who never opens this, and only an explicit opt-out falls back to running
 * against the normal preview.
 */
export function SandboxedE2eTestsSwitch() {
  const { t } = useTranslation("settings");
  const { settings, updateSettings, loading } = useSettings();
  const enabled = !settings?.disableSandboxedE2eTests;
  return (
    <div className="flex items-center space-x-2">
      <Switch
        id="enable-sandboxed-e2e-tests"
        aria-label={t("switches.sandboxedE2eTests")}
        checked={enabled}
        // The stored value is inverted, so an unloaded (or failed) settings
        // query reads as "on" — flipping it then would write an opt-out derived
        // from a state nobody has read yet.
        disabled={!settings}
        onCheckedChange={(checked) => {
          void updateSettings({ disableSandboxedE2eTests: !checked }).catch(
            () => {},
          );
        }}
      />
      <Label htmlFor="enable-sandboxed-e2e-tests">
        {t("switches.sandboxedE2eTests")}
      </Label>
      {!settings && (
        <span
          role={loading ? "status" : "alert"}
          className="text-xs text-muted-foreground"
        >
          {loading
            ? t("switches.loadingSettings")
            : t("switches.couldNotLoadSettings")}
        </span>
      )}
    </div>
  );
}
