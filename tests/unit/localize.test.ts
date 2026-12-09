import { describe, expect, it } from "vitest";
import { localizeField, withOptional } from "../../src/localize";
import { createMockHass } from "../mocks/climate-mock";

describe("localize", () => {
  it("returns English, Hebrew, and Russian labels", () => {
    const enHass = createMockHass({ locale: { language: "en" } });
    const heHass = createMockHass({ locale: { language: "he" } });
    const ruHass = createMockHass({ locale: { language: "ru-RU" } });
    const unknownHass = createMockHass({ locale: { language: "fr" } });

    expect(localizeField(enHass, "show_temperature_in_icon")).toBe(
      "Show temperature instead of icon"
    );
    expect(localizeField(heHass, "show_temperature_in_icon")).toBe(
      "הצג טמפרטורה במקום אייקון"
    );
    expect(localizeField(ruHass, "show_temperature_in_icon")).toBe(
      "Показывать температуру вместо иконки"
    );
    expect(localizeField(unknownHass, "show_temperature_in_icon")).toBe(
      "Show temperature instead of icon"
    );
  });

  it("appends localized optional suffix", () => {
    const hass = createMockHass();
    expect(withOptional(hass, "External temperature sensor")).toBe(
      "External temperature sensor (Optional)"
    );
  });
});
