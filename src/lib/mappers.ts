import type { Settings } from "../types";
import type { SettingsFormValues } from "./formValues";
import { parseDate } from "./dates";

export function settingsToFormValues(settings: Settings): SettingsFormValues {
  return {
    ...settings,
    exam_start: parseDate(settings.exam_start),
    exam_end: parseDate(settings.exam_end)
  };
}

export function sectionValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
