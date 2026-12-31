import { afterEach, describe, expect, it } from "vitest";
import { createConfigService } from "../../src/app/config-service.js";
import { parseConfig } from "../../src/config.js";
import { currentLocale, isLocale, LOCALES, setLocale, t } from "../../src/i18n/index.js";
import { resultHeading } from "../../src/presentation.js";
import { formatKeyHint } from "../../src/key-hints.js";

afterEach(() => setLocale("en"));

describe("TUI copy localization", () => {
  it("keeps English by default and interpolates placeholders", () => {
    expect(currentLocale()).toBe("en");
    expect(t("✓ Done · {time}", { time: "12s" })).toBe("✓ Done · 12s");
    expect(t("Not a key with {x}", { x: 1 })).toBe("Not a key with 1");
  });

  it("uses the Chinese catalog and falls back to English for unknown keys", () => {
    setLocale("zh-CN");
    expect(t("Result")).toBe("结果");
    expect(t("No such copy exists.")).toBe("No such copy exists.");
    expect(t("constructor")).toBe("constructor");
    expect(t("{toString}", {})).toBe("{toString}");
  });

  it("leaves an unfilled placeholder visible instead of dropping it", () => {
    setLocale("zh-CN");
    expect(t("Delete {label}?")).toBe("删除 {label}？");
  });

  it("renders a run heading in the active language", () => {
    const theme = { fg: (_color: string, value: string) => value, bold: (value: string) => value };
    const options = { state: { phase: "ready" as const, requestId: 1 }, contextLabel: "", openHint: "", elapsedSeconds: 12 };
    expect(resultHeading(options, theme, "◌")).toBe("✓ Ready · 12s");
    setLocale("zh-CN");
    expect(resultHeading(options, theme, "◌")).toBe("✓ 就绪 · 12s");
  });

  it("accepts only known locale ids", () => {
    expect(LOCALES).toContain("zh-CN");
    expect(isLocale("zh-CN")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("loads the configured language, preserves it on unrelated saves and rejects unknown locales", async () => {
    const invalid = parseConfig({ version: 1, locale: "fr" });
    expect(invalid.config.locale).toBe("en");
    expect(invalid.warnings).toContainEqual(expect.stringContaining("locale"));

    const { config } = parseConfig({ version: 1, locale: "zh-CN" });
    const service = createConfigService(config, {
      defaultSystemPrompt: "", write: async () => {}, changed() {}, unsaved() {},
    });
    expect(t("Result")).toBe("结果");
    await service.saveContext({ ...service.contextSettings(), timeoutMs: 5000 });
    expect(service.read().locale).toBe("zh-CN");
    expect(t("Result")).toBe("结果");
  });

  it("translates shortcut hints at render time", () => {
    const theme = { fg: (_color: string, value: string) => value, bold: (value: string) => value };
    expect(formatKeyHint(["a", "Accept result"], theme)).toBe("a Accept result");
    setLocale("zh-CN");
    expect(formatKeyHint(["a", "Accept result"], theme)).toBe("a 接受结果");
    expect(formatKeyHint(["v", "Expand"], theme)).toBe("v 展开");
  });
});
