import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/hooks/useSettings";
import { useTranslation } from "react-i18next";

export function AppPreviewDomainsSwitch() {
  const { t } = useTranslation("settings");
  const { settings, updateSettings } = useSettings();

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Switch
          id="enable-app-preview-domains"
          aria-label={t("switches.appPreviewDomains")}
          checked={!!settings?.enableAppPreviewDomains}
          disabled={!settings}
          onCheckedChange={(checked) => {
            // The settings mutation displays its own error toast.
            void updateSettings({ enableAppPreviewDomains: checked }).catch(
              () => {},
            );
          }}
        />
        <Label htmlFor="enable-app-preview-domains">
          {t("switches.appPreviewDomains")}
        </Label>
      </div>
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {t("switches.appPreviewDomainsPrefix")}{" "}
        <code>app-&lt;id&gt;.localhost</code>{" "}
        {t("switches.appPreviewDomainsSuffix")}
      </p>
    </div>
  );
}
