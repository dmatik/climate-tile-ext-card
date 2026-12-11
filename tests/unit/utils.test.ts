import { describe, expect, it } from "vitest";
import {
  DEFAULT_TEMP_RESOLUTION,
  formatTemperature,
  getResolutionClass,
  isEntityInactive,
  parseFiniteNumber,
  parseTempResolution,
  resolveTemperatureDisplay,
  stripCustomConfig,
} from "../../src/utils";
import { createMockHass } from "../mocks/climate-mock";

describe("utils", () => {
  it("strips custom keys and sets type to tile without mutating input", () => {
    const input = {
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      name: "AC",
      show_temperature_in_icon: true,
      temperature_sensor: "sensor.living_room_temperature",
      temp_resolution: 1,
      features: [{ type: "climate-hvac-modes" }],
    };

    const stripped = stripCustomConfig(input);
    expect(stripped).toEqual({
      type: "tile",
      entity: "climate.living_room",
      name: "AC",
      features: [{ type: "climate-hvac-modes" }],
    });
    expect(input.type).toBe("custom:climate-tile-ext-card");
    expect(input.show_temperature_in_icon).toBe(true);
  });

  it("parses and validates temp_resolution", () => {
    expect(parseTempResolution(undefined)).toBe(DEFAULT_TEMP_RESOLUTION);
    expect(parseTempResolution("")).toBe(DEFAULT_TEMP_RESOLUTION);
    expect(parseTempResolution(0)).toBe(0);
    expect(parseTempResolution("1")).toBe(1);
    expect(() => parseTempResolution(2)).toThrow();
    expect(() => parseTempResolution("2")).toThrow();
    expect(() => parseTempResolution(3)).toThrow();
    expect(() => parseTempResolution(1.5)).toThrow();
    expect(() => parseTempResolution("abc")).toThrow();
  });

  it("parses finite numbers safely", () => {
    expect(parseFiniteNumber(22.5)).toBe(22.5);
    expect(parseFiniteNumber("22.5")).toBe(22.5);
    expect(parseFiniteNumber("")).toBeNull();
    expect(parseFiniteNumber(true)).toBeNull();
    expect(parseFiniteNumber(NaN)).toBeNull();
    expect(parseFiniteNumber(Infinity)).toBeNull();
    expect(parseFiniteNumber(-Infinity)).toBeNull();
    expect(parseFiniteNumber([])).toBeNull();
    expect(parseFiniteNumber([2])).toBeNull();
    expect(parseFiniteNumber({})).toBeNull();
    expect(parseFiniteNumber(Symbol("x"))).toBeNull();
    expect(parseFiniteNumber(undefined)).toBeNull();
    expect(parseFiniteNumber(null)).toBeNull();
  });

  it("formats temperature and resolution classes", () => {
    expect(formatTemperature(22.6, 0)).toBe("23°");
    expect(formatTemperature(22.64, 1)).toBe("22.6°");
    expect(formatTemperature(-0.1, 0)).toBe("0°");
    expect(formatTemperature(22.4, 1, { language: "ru" })).toBe("22,4°");
    expect(
      formatTemperature(22.4, 1, {
        language: "en",
        number_format: "decimal_comma",
      })
    ).toBe("22,4°");
    expect(
      formatTemperature(22.4, 1, {
        language: "ru",
        number_format: "comma_decimal",
      })
    ).toBe("22.4°");
    expect(formatTemperature(22.4, 1, { language: "invalid_locale!" })).toBe(
      "22.4°"
    );
    expect(getResolutionClass(0)).toBe("resolution-0");
    expect(getResolutionClass(1)).toBe("resolution-1");
  });

  it("resolves temperature from climate current_temperature or external sensor", () => {
    const hass = createMockHass();

    expect(
      resolveTemperatureDisplay(hass, {
        entity: "climate.living_room",
        show_temperature_in_icon: false,
      })
    ).toBeNull();

    expect(
      resolveTemperatureDisplay(hass, {
        entity: "climate.living_room",
        show_temperature_in_icon: true,
        temp_resolution: 1,
      })
    ).toEqual({
      text: "22.4°",
      resolutionClass: "resolution-1",
      isInactive: false,
    });

    expect(
      resolveTemperatureDisplay(hass, {
        entity: "climate.living_room",
        show_temperature_in_icon: true,
        temperature_sensor: "sensor.living_room_temperature",
        temp_resolution: 1,
      })
    ).toEqual({
      text: "21.9°",
      resolutionClass: "resolution-1",
      isInactive: false,
    });
  });

  it("detects inactive entity states including off, unavailable, unknown, and missing", () => {
    const hass = createMockHass();
    expect(isEntityInactive(hass, "climate.living_room")).toBe(false);
    expect(isEntityInactive(hass, "climate.missing")).toBe(true);
    expect(isEntityInactive(undefined, "climate.living_room")).toBe(true);

    hass.states["climate.living_room"].state = "off";
    expect(isEntityInactive(hass, "climate.living_room")).toBe(true);
    expect(
      resolveTemperatureDisplay(hass, {
        entity: "climate.living_room",
        show_temperature_in_icon: true,
      })
    ).toEqual({
      text: "22.4°",
      resolutionClass: "resolution-1",
      isInactive: true,
    });

    expect(
      resolveTemperatureDisplay(hass, {
        entity: "climate.living_room",
        show_temperature_in_icon: true,
        temperature_sensor: "sensor.living_room_temperature",
      })
    ).toEqual({
      text: "21.9°",
      resolutionClass: "resolution-1",
      isInactive: true,
    });

    hass.states["climate.living_room"].state = "unavailable";
    expect(isEntityInactive(hass, "climate.living_room")).toBe(true);

    hass.states["climate.living_room"].state = "unknown";
    expect(isEntityInactive(hass, "climate.living_room")).toBe(true);
  });

  it("returns null (falls back to icon) when external sensor is unavailable or non-numeric", () => {
    const hass = createMockHass();
    hass.states["sensor.living_room_temperature"].state = "unavailable";

    expect(
      resolveTemperatureDisplay(hass, {
        entity: "climate.living_room",
        show_temperature_in_icon: true,
        temperature_sensor: "sensor.living_room_temperature",
      })
    ).toBeNull();

    hass.states["sensor.living_room_temperature"].state = "unknown";
    expect(
      resolveTemperatureDisplay(hass, {
        entity: "climate.living_room",
        show_temperature_in_icon: true,
        temperature_sensor: "sensor.living_room_temperature",
      })
    ).toBeNull();

    hass.states["sensor.living_room_temperature"].state = "N/A";
    expect(
      resolveTemperatureDisplay(hass, {
        entity: "climate.living_room",
        show_temperature_in_icon: true,
        temperature_sensor: "sensor.living_room_temperature",
      })
    ).toBeNull();

    hass.states["climate.living_room"].attributes.current_temperature = "N/A";
    expect(
      resolveTemperatureDisplay(hass, {
        entity: "climate.living_room",
        show_temperature_in_icon: true,
      })
    ).toBeNull();
  });
});
