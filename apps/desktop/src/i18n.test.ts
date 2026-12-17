import { describe, expect, it } from "vitest";
import { t, UI_STRINGS } from "./i18n";

describe("bilingual VI/EN i18n dictionary", () => {
  it("has matching keys and non-empty translations for both vi and en", () => {
    const viKeys = Object.keys(UI_STRINGS.vi).sort();
    const enKeys = Object.keys(UI_STRINGS.en).sort();
    expect(enKeys).toEqual(viKeys);

    for (const key of viKeys) {
      const k = key as keyof typeof UI_STRINGS.vi;
      expect(t("vi", k).trim().length).toBeGreaterThan(0);
      expect(t("en", k).trim().length).toBeGreaterThan(0);
    }
  });
});
