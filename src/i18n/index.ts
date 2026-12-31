/**
 * TUI copy localization.
 *
 * The English source string is the catalog key, so an untranslated or renamed
 * entry falls back to readable English instead of an empty label or a key name.
 * `{name}` marks a substitution supplied by the caller.
 */
import { zhCN } from "./zh-CN.js";

export const LOCALES = ["en", "zh-CN"] as const;
export type Locale = typeof LOCALES[number];

const catalogs: Record<Exclude<Locale, "en">, Record<string, string>> = { "zh-CN": zhCN };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/**
 * One extension instance renders one language at a time, so the active locale
 * lives here rather than threading through every render function signature.
 */
let active: Locale = "en";

export function setLocale(next: Locale): void {
  active = next;
}

export function currentLocale(): Locale {
  return active;
}

export function t(template: string, params?: Readonly<Record<string, string | number>>): string {
  const translated = active !== "en" && Object.hasOwn(catalogs[active], template) ? catalogs[active][template] : template;
  if (!params) return translated;
  return translated.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = Object.hasOwn(params, name) ? params[name] : undefined;
    return value === undefined ? match : String(value);
  });
}

// 仅在通知和任务详情渲染时翻译，保留模型输入和历史诊断的原文。
export function translateProjectWarning(warning: string): string {
  const label = warning.match(/^Directory reference (".*") unavailable: missing or unreadable path\.$/s)?.[1];
  return label ? t("Directory reference {label} unavailable: missing or unreadable path.", { label }) : warning;
}
