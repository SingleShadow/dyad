import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useScrollAndNavigateTo } from "@/hooks/useScrollAndNavigateTo";
import { useAtom } from "jotai";
import { activeSettingsSectionAtom } from "@/atoms/viewAtoms";
import { SECTION_IDS, SETTINGS_SEARCH_INDEX } from "@/lib/settingsSearchIndex";
import Fuse from "fuse.js";
import { SearchIcon, XIcon } from "lucide-react";

type SettingsSection = {
  id: string;
  labelKey: string;
};

const SETTINGS_SECTIONS = [
  { id: SECTION_IDS.general, labelKey: "sections.general" },
  { id: SECTION_IDS.workflow, labelKey: "sections.workflow" },
  { id: SECTION_IDS.ai, labelKey: "sections.ai" },
  { id: SECTION_IDS.providers, labelKey: "sections.providers" },
  { id: SECTION_IDS.telemetry, labelKey: "sections.telemetry" },
  { id: SECTION_IDS.integrations, labelKey: "sections.integrations" },
  { id: SECTION_IDS.agentPermissions, labelKey: "sections.agentPermissions" },
  { id: SECTION_IDS.advanced, labelKey: "sections.advanced" },
  { id: SECTION_IDS.experiments, labelKey: "sections.experiments" },
  { id: SECTION_IDS.dangerZone, labelKey: "sections.dangerZone" },
] as const satisfies SettingsSection[];

export function SettingsList({ show }: { show: boolean }) {
  const { t } = useTranslation("settings");
  /**
   * Search runs over the translated strings so a query in the user's language
   * matches; the static index only stores i18n keys.
   */
  const translatedIndex = useMemo(
    () =>
      SETTINGS_SEARCH_INDEX.map((item) => ({
        ...item,
        label: t(item.labelKey),
        description: t(item.descriptionKey),
        sectionLabel: t(item.sectionKey),
      })),
    [t],
  );
  const searchableFuse = useMemo(
    () =>
      new Fuse(translatedIndex, {
        keys: [
          { name: "label", weight: 2 },
          { name: "description", weight: 1 },
          { name: "keywords", weight: 1.5 },
          { name: "sectionLabel", weight: 0.5 },
        ],
        threshold: 0.4,
        includeScore: true,
        ignoreLocation: true,
      }),
    [translatedIndex],
  );
  const [activeSection, setActiveSection] = useAtom(activeSettingsSectionAtom);
  const [searchQuery, setSearchQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollAndNavigateTo = useScrollAndNavigateTo("/settings", {
    behavior: "smooth",
    block: "start",
  });

  const scrollAndNavigateToWithHighlight = useScrollAndNavigateTo("/settings", {
    behavior: "smooth",
    block: "start",
    highlight: true,
  });

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    return searchableFuse.search(searchQuery.trim());
  }, [searchQuery, searchableFuse]);

  useEffect(() => {
    if (!show) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
            return;
          }
        }
      },
      { rootMargin: "-20% 0px -80% 0px", threshold: 0 },
    );

    for (const section of SETTINGS_SECTIONS) {
      const el = document.getElementById(section.id);
      if (el) {
        observer.observe(el);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, [show, setActiveSection]);

  if (!show) {
    return null;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-shrink-0 p-4">
        <h2 className="text-lg font-semibold tracking-tight">{t("title")}</h2>
      </div>
      <div className="flex-shrink-0 px-4 pb-2">
        <div className="relative">
          <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchAriaLabel")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-md border border-input bg-transparent pl-8 pr-8 py-1.5 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery("");
                inputRef.current?.focus();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={t("clearSearch")}
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
      <ScrollArea className="flex-grow">
        <div className="space-y-1 p-4 pt-0">
          {searchResults !== null ? (
            searchResults.length > 0 ? (
              searchResults.map((result) => (
                <button
                  key={`${result.item.id}-${result.refIndex}`}
                  onClick={() => {
                    scrollAndNavigateToWithHighlight(
                      result.item.id,
                      result.item.sectionId,
                    );
                    setSearchQuery("");
                  }}
                  className="w-full text-left px-3 py-2 rounded-md text-sm transition-colors hover:bg-sidebar-accent"
                >
                  <div className="font-medium">{result.item.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {result.item.sectionLabel}
                  </div>
                </button>
              ))
            ) : (
              <div className="px-3 py-4 text-sm text-muted-foreground text-center">
                {t("noSettingsFound")}
              </div>
            )
          ) : (
            SETTINGS_SECTIONS.map((section) => (
              <button
                key={section.id}
                onClick={() => scrollAndNavigateTo(section.id)}
                className={cn(
                  "w-full text-left px-3 py-2 rounded-md text-sm transition-colors",
                  activeSection === section.id
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                    : "hover:bg-sidebar-accent",
                )}
              >
                {t(section.labelKey)}
              </button>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
