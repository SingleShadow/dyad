import { ShellExperimentSwitch } from "@/components/ShellExperimentSwitch";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../contexts/ThemeContext";
import { ProviderSettingsGrid } from "@/components/ProviderSettings";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import { ipc } from "@/ipc/types";
import { showSuccess, showError } from "@/lib/toast";
import { TelemetrySwitch } from "@/components/TelemetrySwitch";
import { MaxToolCallStepsSelector } from "@/components/MaxToolCallStepsSelector";
import { SystemResourceUsageSwitch } from "@/components/SystemResourceUsageSwitch";
import { useSettings } from "@/hooks/useSettings";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { useAppVersion } from "@/hooks/useAppVersion";
import { BackButton } from "@/components/ui/back-button";
import { GitHubIntegration } from "@/components/GitHubIntegration";
import { GitLabIntegration } from "@/components/GitLabIntegration";
import { GitLabPublishingExperimentSwitch } from "@/components/GitLabPublishingExperimentSwitch";
import { VercelIntegration } from "@/components/VercelIntegration";
import { CloudflareIntegration } from "@/components/CloudflareIntegration";
import { SupabaseIntegration } from "@/components/SupabaseIntegration";
import { CustomAppsFolderSelector } from "@/components/CustomAppsFolderSelector";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AppBlueprintSwitch } from "@/components/AppBlueprintSwitch";
import { TestingForNewAppsSwitch } from "@/components/TestingForNewAppsSwitch";
import { SandboxedE2eTestsSwitch } from "@/components/SandboxedE2eTestsSwitch";
import { ParallelTestRunSettings } from "@/components/ParallelTestRunSettings";
import { AutoExpandPreviewSwitch } from "@/components/AutoExpandPreviewSwitch";
import { KeepPreviewsRunningSwitch } from "@/components/KeepPreviewsRunningSwitch";
import { ChatEventNotificationSwitch } from "@/components/ChatEventNotificationSwitch";
import { SuggestedPromptsSwitch } from "@/components/SuggestedPromptsSwitch";
import { AutoUpdateSwitch } from "@/components/AutoUpdateSwitch";
import { ReleaseChannelSelector } from "@/components/ReleaseChannelSelector";
import { NeonIntegration } from "@/components/NeonIntegration";
import { RuntimeModeSelector } from "@/components/RuntimeModeSelector";
import { NodePathSelector } from "@/components/NodePathSelector";
import { AgentToolsSettings } from "@/components/settings/AgentToolsSettings";
import { ZoomSelector } from "@/components/ZoomSelector";
import { LanguageSelector } from "@/components/LanguageSelector";
import { DefaultChatModeSelector } from "@/components/DefaultChatModeSelector";
import { ContextCompactionSwitch } from "@/components/ContextCompactionSwitch";
import { BlockUnsafeNpmPackagesSwitch } from "@/components/BlockUnsafeNpmPackagesSwitch";
import { CloudSandboxExperimentSwitch } from "@/components/CloudSandboxExperimentSwitch";
import { MultiWindowExperimentSwitch } from "@/components/MultiWindowExperimentSwitch";
import { NeonBranchProtectionSwitch } from "@/components/NeonBranchProtectionSwitch";
import { ClaudeCodeSubscriptionExperimentSwitch } from "@/components/ClaudeCodeSubscriptionExperimentSwitch";
import { AppPreviewDomainsSwitch } from "@/components/AppPreviewDomainsSwitch";
import { PreviewCookieIsolationSwitch } from "@/components/PreviewCookieIsolationSwitch";
import { TestRunInPreviewSwitch } from "@/components/TestRunInPreviewSwitch";
import { AutoApproveSqlSwitch } from "@/components/AutoApproveSqlSwitch";
import { AutoApproveMcpSwitch } from "@/components/AutoApproveMcpSwitch";
import { useSetAtom } from "jotai";
import { activeSettingsSectionAtom } from "@/atoms/viewAtoms";
import { SECTION_IDS, SETTING_IDS } from "@/lib/settingsSearchIndex";
import { SubagentSettings } from "@/components/settings/SubagentSettings";
import { RunTypeScriptForWholeProjectSwitch } from "@/components/RunTypeScriptForWholeProjectSwitch";

const hint = "text-[13px] leading-relaxed text-muted-foreground";

/**
 * A single settings group: a sticky label + description in the left rail and its
 * controls in the right column. Sections are separated by a hairline rule rather
 * than boxed cards, so the surface stays flat — no elevation shadows.
 */
function SettingsSection({
  id,
  title,
  description,
  tone = "default",
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  tone?: "default" | "danger";
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "grid grid-cols-1 gap-x-12 gap-y-5 border-t py-8 first:border-t-0 first:pt-0 md:grid-cols-[minmax(150px,190px)_1fr]",
        "scroll-mt-20",
        tone === "danger" ? "border-destructive/20" : "border-border/60",
      )}
    >
      <div className="self-start md:sticky md:top-6">
        <h2
          className={cn(
            "text-[15px] font-semibold tracking-tight",
            tone === "danger" ? "text-destructive" : "text-foreground",
          )}
        >
          {title}
        </h2>
        {description && <p className={cn("mt-1.5", hint)}>{description}</p>}
      </div>
      <div className="min-w-0 space-y-6">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation("settings");
  const queryClient = useQueryClient();
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const appVersion = useAppVersion();
  const { settings, updateSettings } = useSettings();
  const setActiveSettingsSection = useSetAtom(activeSettingsSectionAtom);

  useEffect(() => {
    setActiveSettingsSection(SECTION_IDS.general);
  }, [setActiveSettingsSection]);

  const handleResetEverything = async () => {
    setIsResetting(true);
    try {
      await ipc.system.resetAll();
      showSuccess(t("dangerZone.resetSuccess"));
    } catch (error) {
      console.error("Error resetting:", error);
      showError(
        error instanceof Error ? error.message : t("dangerZone.resetFailed"),
      );
    } finally {
      setIsResetting(false);
      setIsResetDialogOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-6 py-8 md:px-10">
        <BackButton />

        <header className="mt-1 mb-9">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {t("title")}
          </h1>
          <p className={cn("mt-1", hint)}>{t("pageSubtitle")}</p>
        </header>

        <div>
          <GeneralSettings appVersion={appVersion} />
          <WorkflowSettings />
          <AISettings />

          <SettingsSection
            id={SECTION_IDS.providers}
            title={t("sections.providers")}
            description={t("sectionDescriptions.providers")}
          >
            <ProviderSettingsGrid />
          </SettingsSection>

          <SettingsSection
            id={SECTION_IDS.telemetry}
            title={t("sections.telemetry")}
            description={t("sectionDescriptions.telemetry")}
          >
            <div id={SETTING_IDS.telemetry} className="space-y-1.5">
              <TelemetrySwitch />
              <p className={hint}>{t("telemetry.description")}</p>
            </div>

            <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <span className="font-medium">{t("telemetry.telemetryId")}</span>
              <span className="rounded-md border border-border/60 bg-muted/50 px-2 py-0.5 font-mono text-foreground">
                {settings ? settings.telemetryUserId : "n/a"}
              </span>
            </div>
          </SettingsSection>

          <SettingsSection
            id={SECTION_IDS.integrations}
            title={t("sections.integrations")}
            description={t("sectionDescriptions.integrations")}
          >
            <div id={SETTING_IDS.github}>
              <GitHubIntegration />
            </div>
            <div id={SETTING_IDS.gitlab}>
              <GitLabIntegration />
            </div>
            <div id={SETTING_IDS.vercel}>
              <VercelIntegration />
            </div>
            <div id={SETTING_IDS.cloudflare}>
              <CloudflareIntegration />
            </div>
            <div id={SETTING_IDS.supabase}>
              <SupabaseIntegration />
            </div>
            <div id={SETTING_IDS.neon}>
              <NeonIntegration />
            </div>
          </SettingsSection>

          <SettingsSection
            id={SECTION_IDS.agentPermissions}
            title={t("sections.agentPermissions")}
            description={t("sectionDescriptions.agentPermissions")}
          >
            <AgentToolsSettings />
          </SettingsSection>

          <SettingsSection
            id={SECTION_IDS.advanced}
            title={t("sections.advanced")}
            description={t("sectionDescriptions.advanced")}
          >
            <div
              id={SETTING_IDS.enableSandboxScriptExecution}
              className="space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <Switch
                  id="enable-sandbox-script-execution"
                  aria-label={t("advancedSettings.sandboxScriptExecution")}
                  checked={!!settings?.enableSandboxScriptExecution}
                  onCheckedChange={(checked) => {
                    updateSettings({
                      enableSandboxScriptExecution: checked,
                    });
                  }}
                />
                <Label htmlFor="enable-sandbox-script-execution">
                  {t("advancedSettings.sandboxScriptExecution")}
                </Label>
              </div>
              <p className={hint}>
                {t("advancedSettings.sandboxScriptExecutionDescription")}
              </p>
            </div>

            <div id={SETTING_IDS.blockUnsafeNpmPackages}>
              <BlockUnsafeNpmPackagesSwitch />
            </div>

            <div id={SETTING_IDS.autoApproveNonSchemaSql}>
              <AutoApproveSqlSwitch />
            </div>
          </SettingsSection>

          <SettingsSection
            id={SECTION_IDS.experiments}
            title={t("sections.experiments")}
            description={t("sectionDescriptions.experiments")}
          >
            <div id={SETTING_IDS.enableShellTool}>
              <ShellExperimentSwitch />
            </div>
            <div id={SETTING_IDS.enableCloudSandbox}>
              <CloudSandboxExperimentSwitch />
            </div>

            <div id={SETTING_IDS.enableMultiWindow}>
              <MultiWindowExperimentSwitch />
            </div>
            <div id={SETTING_IDS.enableNeonBranchProtection}>
              <NeonBranchProtectionSwitch />
            </div>
            <div id={SETTING_IDS.enableClaudeCodeSubscription}>
              <ClaudeCodeSubscriptionExperimentSwitch />
            </div>

            <div id={SETTING_IDS.enableAppPreviewDomains}>
              <AppPreviewDomainsSwitch />
            </div>

            <div id={SETTING_IDS.enablePreviewCookieIsolation}>
              <PreviewCookieIsolationSwitch />
            </div>

            <div id={SETTING_IDS.enableTestRunInPreview}>
              <TestRunInPreviewSwitch />
            </div>

            <div id={SETTING_IDS.autoApproveSafeMcpTools}>
              <AutoApproveMcpSwitch />
            </div>

            <div
              id={SETTING_IDS.enableOwnServerDeployment}
              className="space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <Switch
                  id="enable-own-server-deployment"
                  aria-label={t("experimentSettings.ownServerDeployment")}
                  checked={!!settings?.enableOwnServerDeployment}
                  onCheckedChange={(checked) => {
                    updateSettings({ enableOwnServerDeployment: checked });
                  }}
                />
                <Label htmlFor="enable-own-server-deployment">
                  {t("experimentSettings.ownServerDeployment")}
                </Label>
              </div>
              <p className={hint}>
                {t("experimentSettings.ownServerDeploymentDescription")}
              </p>
            </div>

            <div id={SETTING_IDS.enableGitlabPublishing}>
              <GitLabPublishingExperimentSwitch />
            </div>

            <div id={SETTING_IDS.enableMcpToolSearch} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Switch
                  id="enable-mcp-tool-search"
                  aria-label={t("experimentSettings.mcpToolSearch")}
                  disabled={!settings?.enableSandboxScriptExecution}
                  checked={
                    !!settings?.enableMcpToolSearch &&
                    !!settings?.enableSandboxScriptExecution
                  }
                  onCheckedChange={(checked) => {
                    updateSettings({
                      enableMcpToolSearch: checked,
                    });
                  }}
                />
                <Label htmlFor="enable-mcp-tool-search">
                  {t("experimentSettings.mcpToolSearch")}
                </Label>
              </div>
              <p className={hint}>
                {t("experimentSettings.mcpToolSearchDescription")}
              </p>
              {!settings?.enableSandboxScriptExecution && (
                <p className="text-xs text-amber-700 dark:text-amber-500">
                  {t("experimentSettings.mcpToolSearchDisabledHint")}
                </p>
              )}
            </div>

            <div
              id={SETTING_IDS.enableAppScopedPlugins}
              className="space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <Switch
                  id="enable-app-scoped-plugins"
                  aria-label="Enable app-specific plugin configurations"
                  checked={!!settings?.enableAppScopedPlugins}
                  disabled={!settings}
                  onCheckedChange={(checked) => {
                    void updateSettings({
                      enableAppScopedPlugins: checked,
                    })
                      // Plugin data is read differently with the experiment
                      // on and off.
                      .then(() =>
                        queryClient.invalidateQueries({
                          queryKey: queryKeys.mcp.all,
                        }),
                      )
                      .catch(() => {});
                  }}
                />
                <Label htmlFor="enable-app-scoped-plugins">
                  Enable app-specific plugin configurations
                </Label>
              </div>
              <p className={hint}>
                Choose which apps each plugin is available in, and give some
                apps a different configuration of the same plugin, such as a
                different account or credentials.
              </p>
            </div>

            <div
              id={SETTING_IDS.enablePnpmMinimumReleaseAgeWarning}
              className="space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <Switch
                  id="enable-pnpm-minimum-release-age-warning"
                  aria-label={t("experimentSettings.pnpmUpgradeWarning")}
                  checked={!!settings?.enablePnpmMinimumReleaseAgeWarning}
                  onCheckedChange={(checked) => {
                    updateSettings({
                      enablePnpmMinimumReleaseAgeWarning: checked,
                    });
                  }}
                />
                <Label htmlFor="enable-pnpm-minimum-release-age-warning">
                  {t("experimentSettings.pnpmUpgradeWarning")}
                </Label>
              </div>
              <p className={hint}>
                {t("experimentSettings.pnpmUpgradeWarningDescription")}
              </p>
            </div>

            <div id={SETTING_IDS.enableCodeExplorer} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Switch
                  id="enable-code-explorer"
                  aria-label={t("experimentSettings.codeExplorer")}
                  checked={!!settings?.enableCodeExplorer}
                  onCheckedChange={(checked) => {
                    updateSettings({
                      enableCodeExplorer: checked,
                    });
                  }}
                />
                <Label htmlFor="enable-code-explorer">
                  {t("experimentSettings.codeExplorer")}
                </Label>
              </div>
              <p className={hint}>
                {t("experimentSettings.codeExplorerDescription")}
              </p>
            </div>

            <RunTypeScriptForWholeProjectSwitch />

            <SubagentSettings />
          </SettingsSection>

          <SettingsSection
            id={SECTION_IDS.dangerZone}
            title={t("sections.dangerZone")}
            description={t("sectionDescriptions.dangerZone")}
            tone="danger"
          >
            <div
              id={SETTING_IDS.reset}
              className="flex flex-col gap-4 rounded-xl border border-destructive/25 bg-destructive/[0.035] p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-destructive/[0.08]"
            >
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  {t("dangerZone.resetEverything")}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t("dangerZone.resetDescription")}
                </p>
              </div>
              <Button
                variant="destructive"
                onClick={() => setIsResetDialogOpen(true)}
                disabled={isResetting}
                className="shrink-0"
              >
                {isResetting
                  ? t("dangerZone.resetting")
                  : t("dangerZone.resetEverything")}
              </Button>
            </div>
          </SettingsSection>
        </div>
      </div>

      <ConfirmationDialog
        isOpen={isResetDialogOpen}
        title={t("dangerZone.resetEverything")}
        message={t("dangerZone.resetConfirmation")}
        confirmText={
          isResetting
            ? t("dangerZone.resetting")
            : t("dangerZone.resetEverything")
        }
        cancelText={t("cancel", { ns: "common" })}
        confirmDisabled={isResetting}
        onConfirm={handleResetEverything}
        onCancel={() => setIsResetDialogOpen(false)}
      />
    </div>
  );
}

export function GeneralSettings({ appVersion }: { appVersion: string | null }) {
  const { t } = useTranslation("settings");
  const { theme, setTheme } = useTheme();

  return (
    <SettingsSection
      id={SECTION_IDS.general}
      title={t("sections.general")}
      description={t("sectionDescriptions.general")}
    >
      <div id={SETTING_IDS.theme} className="flex items-center gap-4">
        <label className="text-sm font-medium text-foreground">
          {t("general.theme")}
        </label>

        <div className="inline-flex rounded-lg border border-border/50 bg-muted/60 p-1">
          {(
            [
              ["system", t("general.themeSystem")],
              ["light", t("general.themeLight")],
              ["dark", t("general.themeDark")],
            ] as const
          ).map(([option, label]) => (
            <button
              key={option}
              onClick={() => setTheme(option)}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                theme === option
                  ? "border border-border/70 bg-(--background-lightest) text-foreground"
                  : "border border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <LanguageSelector />
      <div id={SETTING_IDS.showSystemResourceUsage}>
        <SystemResourceUsageSwitch />
      </div>

      <div id={SETTING_IDS.zoom}>
        <ZoomSelector />
      </div>

      <div id={SETTING_IDS.autoUpdate} className="space-y-1.5">
        <AutoUpdateSwitch />
        <p className={hint}>{t("general.autoUpdateDescription")}</p>
      </div>

      <div id={SETTING_IDS.releaseChannel}>
        <ReleaseChannelSelector />
      </div>

      <div id={SETTING_IDS.runtimeMode}>
        <RuntimeModeSelector />
      </div>
      <div id={SETTING_IDS.nodePath}>
        <NodePathSelector />
      </div>
      <div id={SETTING_IDS.customAppsFolder}>
        <CustomAppsFolderSelector />
      </div>

      <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <span className="font-medium">{t("general.appVersion")}</span>
        <span className="rounded-md border border-border/60 bg-muted/50 px-2 py-0.5 font-mono text-foreground">
          {appVersion ? appVersion : "-"}
        </span>
      </div>
    </SettingsSection>
  );
}

export function WorkflowSettings() {
  const { t } = useTranslation("settings");
  return (
    <SettingsSection
      id={SECTION_IDS.workflow}
      title={t("sections.workflow")}
      description={t("sectionDescriptions.workflow")}
    >
      <div id={SETTING_IDS.defaultChatMode}>
        <DefaultChatModeSelector />
      </div>

      <div id={SETTING_IDS.appBlueprint} className="space-y-1.5">
        <AppBlueprintSwitch />
        <p className={hint}>{t("workflow.appBlueprintDescription")}</p>
      </div>

      <div id={SETTING_IDS.testingForNewApps} className="space-y-1.5">
        <TestingForNewAppsSwitch />
        <p className={hint}>{t("workflowDescriptions.testingForNewApps")}</p>
      </div>

      <div id={SETTING_IDS.sandboxedE2eTests} className="space-y-1.5">
        <SandboxedE2eTestsSwitch />
        <p className={hint}>{t("workflowDescriptions.sandboxedE2eTests")}</p>
      </div>

      <div id={SETTING_IDS.parallelTestRuns}>
        <ParallelTestRunSettings />
      </div>

      <div id={SETTING_IDS.autoExpandPreview} className="space-y-1.5">
        <AutoExpandPreviewSwitch />
        <p className={hint}>{t("workflowDescriptions.autoExpandPreview")}</p>
      </div>

      <div id={SETTING_IDS.keepPreviewsRunning} className="space-y-1.5">
        <KeepPreviewsRunningSwitch />
        <p className={hint}>{t("workflowDescriptions.keepPreviewsRunning")}</p>
      </div>

      <div id={SETTING_IDS.chatEventNotification} className="space-y-1.5">
        <ChatEventNotificationSwitch />
        <p className={hint}>
          {t("workflowDescriptions.chatEventNotification")}
        </p>
      </div>

      <div id={SETTING_IDS.suggestedPrompts} className="space-y-1.5">
        <SuggestedPromptsSwitch />
        <p className={hint}>{t("workflowDescriptions.suggestedPrompts")}</p>
      </div>
    </SettingsSection>
  );
}

export function AISettings() {
  const { t } = useTranslation("settings");
  return (
    <SettingsSection
      id={SECTION_IDS.ai}
      title={t("sections.ai")}
      description={t("sectionDescriptions.ai")}
    >
      <div id={SETTING_IDS.maxToolCallSteps}>
        <MaxToolCallStepsSelector />
      </div>

      <div id={SETTING_IDS.contextCompaction} className="space-y-1.5">
        <ContextCompactionSwitch />
        <p className={hint}>{t("aiDescriptions.contextCompaction")}</p>
      </div>
    </SettingsSection>
  );
}
