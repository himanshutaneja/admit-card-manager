import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import type { Dayjs } from "dayjs";

dayjs.extend(customParseFormat);

export const DATE_FORMAT = "DD-MM-YYYY";
export const DATE_PARSE_FORMATS = [DATE_FORMAT, "YYYY-MM-DD", "YYYY/MM/DD", "DD/MM/YYYY"];
export const TIME_FORMAT = "hh:mm A";

export function parseDate(value: string | undefined) {
  const text = String(value ?? "").trim();
  if (!text) return undefined;
  for (const format of DATE_PARSE_FORMATS) {
    const parsed = dayjs(text, format, true);
    if (parsed.isValid()) return parsed;
  }
  const parsed = dayjs(text);
  return parsed.isValid() ? parsed : undefined;
}

export function formatDateValue(value: Dayjs | undefined) {
  return value?.format(DATE_FORMAT) ?? "";
}

export function formatDateText(value: string | undefined) {
  return parseDate(value)?.format(DATE_FORMAT) ?? String(value ?? "");
}
