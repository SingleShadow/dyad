import React from "react";
import { useSettings } from "@/hooks/useSettings";
import { SettingField } from "@/components/settings/SettingField";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEFAULT_MAX_TOOL_CALL_STEPS } from "@/constants/settings_constants";
import { useTranslation } from "react-i18next";

interface OptionInfo {
  value: string;
  labelKey:
    | "ai.maxStepsLow"
    | "ai.maxStepsMedium"
    | "ai.maxStepsDefault"
    | "ai.maxStepsHigh";
  descriptionKey:
    | "ai.maxStepsLowDescription"
    | "ai.maxStepsMediumDescription"
    | "ai.maxStepsDefaultDescription"
    | "ai.maxStepsHighDescription";
  count: number;
}

const defaultValue = "default";

const options: OptionInfo[] = [
  {
    value: "25",
    labelKey: "ai.maxStepsLow",
    descriptionKey: "ai.maxStepsLowDescription",
    count: 25,
  },
  {
    value: "50",
    labelKey: "ai.maxStepsMedium",
    descriptionKey: "ai.maxStepsMediumDescription",
    count: 50,
  },
  {
    value: defaultValue,
    labelKey: "ai.maxStepsDefault",
    descriptionKey: "ai.maxStepsDefaultDescription",
    count: DEFAULT_MAX_TOOL_CALL_STEPS,
  },
  {
    value: "200",
    labelKey: "ai.maxStepsHigh",
    descriptionKey: "ai.maxStepsHighDescription",
    count: 200,
  },
];

export const MaxToolCallStepsSelector: React.FC = () => {
  const { settings, updateSettings } = useSettings();
  const { t } = useTranslation("settings");

  const handleValueChange = (value: string) => {
    if (value === "default") {
      updateSettings({ maxToolCallSteps: undefined });
    } else {
      const numValue = parseInt(value, 10);
      updateSettings({ maxToolCallSteps: numValue });
    }
  };

  // Determine the current value
  const rawValue = settings?.maxToolCallSteps;
  const currentValue =
    rawValue == null || rawValue === DEFAULT_MAX_TOOL_CALL_STEPS
      ? defaultValue
      : rawValue.toString();

  // Find the current option to display its description
  const currentOption =
    options.find((opt) => opt.value === currentValue) ||
    options.find((opt) => opt.value === defaultValue) ||
    options[0];

  return (
    <SettingField
      htmlFor="max-tool-call-steps"
      label={t("ai.maxToolCallSteps")}
      description={t(currentOption.descriptionKey, {
        count: currentOption.count,
      })}
    >
      <Select
        value={currentValue}
        onValueChange={(v) => v && handleValueChange(v)}
      >
        <SelectTrigger
          className="w-full sm:w-[240px]"
          id="max-tool-call-steps"
          aria-describedby="max-tool-call-steps-description"
        >
          <SelectValue placeholder={t("ai.selectMaxToolCallSteps")} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {t(option.labelKey, { count: option.count })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SettingField>
  );
};
