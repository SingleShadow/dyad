import { useSettings } from "@/hooks/useSettings";
import { useFreeAgentQuota } from "@/hooks/useFreeAgentQuota";
import { SettingField } from "@/components/settings/SettingField";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ChatMode } from "@/lib/schemas";
import { isDyadProEnabled, getEffectiveDefaultChatMode } from "@/lib/schemas";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import {
  FREE_PRO_MODEL_FALLBACK_CHAT_MODE,
  isFreeProBuildModeCombination,
  isFreeProModel,
} from "@/lib/freeProModel";
import { FREE_AGENT_QUOTA_LIMIT } from "@/lib/free_agent_quota_limit";

export function DefaultChatModeSelector() {
  const { settings, updateSettings, envVars } = useSettings();
  const { quotaStatus } = useFreeAgentQuota();
  const { t } = useTranslation("settings");

  useEffect(() => {
    if (
      settings &&
      isFreeProBuildModeCombination(
        settings.selectedModel,
        settings.defaultChatMode,
      )
    ) {
      updateSettings({ defaultChatMode: FREE_PRO_MODEL_FALLBACK_CHAT_MODE });
    }
  }, [settings, updateSettings]);

  if (!settings) {
    return null;
  }

  const isProEnabled = isDyadProEnabled(settings);
  const isDyadFreeSelected = isFreeProModel(settings.selectedModel);
  const effectiveDefault = getEffectiveDefaultChatMode(settings, envVars);

  const handleDefaultChatModeChange = (value: ChatMode) => {
    if (isFreeProBuildModeCombination(settings.selectedModel, value)) {
      return;
    }
    updateSettings({ defaultChatMode: value });
  };

  const getModeDisplayName = (mode: ChatMode) => {
    switch (mode) {
      case "build":
        return t("workflow.chatModeBuild");
      case "local-agent":
        return isProEnabled
          ? t("workflow.chatModeAgent")
          : t("workflow.chatModeBasicAgent");
      case "ask":
        return t("workflow.chatModeAsk");
      case "plan":
        return t("workflow.chatModePlan");
      default:
        throw new Error(`Unknown chat mode: ${mode}`);
    }
  };

  return (
    <SettingField
      htmlFor="default-chat-mode"
      label={t("workflow.defaultChatMode")}
      description={t("workflow.defaultChatModeDescription")}
    >
      <Select
        value={effectiveDefault}
        onValueChange={(v) => v && handleDefaultChatModeChange(v)}
      >
        <SelectTrigger
          className="w-full sm:w-[240px]"
          id="default-chat-mode"
          aria-describedby="default-chat-mode-description"
        >
          <SelectValue>{getModeDisplayName(effectiveDefault)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="local-agent">
            <div className="flex flex-col items-start">
              <span className="font-medium">
                {isProEnabled
                  ? t("workflow.chatModeAgent")
                  : t("workflow.chatModeBasicAgent")}
              </span>
              <span className="text-xs text-muted-foreground">
                {isProEnabled
                  ? t("workflow.chatModeAgentHint")
                  : quotaStatus?.isQuotaExceeded
                    ? t("workflow.chatModeAgentQuotaExceeded")
                    : t("workflow.chatModeAgentFreeTier", {
                        count: FREE_AGENT_QUOTA_LIMIT,
                      })}
              </span>
            </div>
          </SelectItem>
          <SelectItem value="build" disabled={isDyadFreeSelected}>
            <div className="flex flex-col items-start">
              <span className="font-medium">{t("workflow.chatModeBuild")}</span>
              <span className="text-xs text-muted-foreground">
                {isDyadFreeSelected
                  ? t("workflow.chatModeBuildFreeModelHint")
                  : t("workflow.chatModeBuildHint")}
              </span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>
    </SettingField>
  );
}
