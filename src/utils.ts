import type {
  ClimateTileExtCardConfig,
  HomeAssistant,
  LovelaceCardConfig,
  TempResolution,
} from "./types";

export const CARD_TYPE = "custom:climate-tile-ext-card";
export const DEFAULT_TEMP_RESOLUTION: TempResolution = 1;

export const CUSTOM_CONFIG_KEYS = [
  "show_temperature_in_icon",
  "temperature_sensor",
  "temp_resolution",
] as const;

export interface TemperatureDisplay {
  text: string;
  resolutionClass: "resolution-0" | "resolution-1";
  isInactive: boolean;
}

const INACTIVE_ENTITY_STATES = new Set(["off", "unavailable", "unknown"]);

export function isEntityInactive(
  hass: HomeAssistant | undefined,
  entityId: string | undefined
): boolean {
  if (!hass || !entityId) {
    return true;
  }
  const state = hass.states?.[entityId]?.state;
  return !state || INACTIVE_ENTITY_STATES.has(state);
}

export function parseFiniteNumber(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") {
    return null;
  }
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function parseTempResolution(value: unknown): TempResolution {
  const isBlank =
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "");
  if (isBlank) {
    return DEFAULT_TEMP_RESOLUTION;
  }
  const parsed = parseFiniteNumber(value);
  if (
    parsed === null ||
    !Number.isInteger(parsed) ||
    (parsed !== 0 && parsed !== 1)
  ) {
    throw new Error(
      "Temperature Resolution must be a number and only 0 or 1"
    );
  }
  return parsed as TempResolution;
}

/**
 * Returns a copy of the config suitable for the core `<hui-tile-card>` and
 * `<hui-tile-card-editor>` with `type: "tile"` and custom extension keys stripped.
 */
export function stripCustomConfig(
  config: LovelaceCardConfig
): LovelaceCardConfig {
  const cleaned: LovelaceCardConfig = {
    ...config,
    type: "tile",
  };
  for (const key of CUSTOM_CONFIG_KEYS) {
    delete cleaned[key];
  }
  return cleaned;
}

export function getResolutionClass(
  resolution: TempResolution
): TemperatureDisplay["resolutionClass"] {
  return resolution === 0 ? "resolution-0" : "resolution-1";
}

export function formatTemperature(
  value: number,
  resolution: TempResolution,
  locale?: HomeAssistant["locale"]
): string {
  const normalized = resolution === 0 ? Math.round(value) : value;
  const safeValue = Object.is(normalized, -0) ? 0 : normalized;

  if (locale?.language) {
    const numberFormat = locale.number_format;
    const intlLocale =
      numberFormat === "comma_decimal"
        ? "en"
        : numberFormat === "decimal_comma"
          ? "de"
          : numberFormat === "space_comma"
            ? "fr"
            : numberFormat === "system"
              ? undefined
              : locale.language;
    try {
      const formatted = new Intl.NumberFormat(intlLocale, {
        minimumFractionDigits: resolution,
        maximumFractionDigits: resolution,
        useGrouping: false,
      })
        .format(safeValue)
        .replace(/[\u200e\u200f]/g, "");
      return `${formatted}°`;
    } catch {
      // Fall back to toFixed below
    }
  }

  const formatted =
    resolution === 0 ? safeValue.toString() : safeValue.toFixed(resolution);
  return `${formatted}°`;
}

/**
 * Resolves the formatted temperature to display inside `<ha-tile-icon>`, or
 * `null` when temperature-in-icon is disabled or the source reading is
 * unavailable / non-numeric (falling back to the standard climate icon).
 */
export function resolveTemperatureDisplay(
  hass: HomeAssistant | undefined,
  config: Partial<ClimateTileExtCardConfig> | undefined
): TemperatureDisplay | null {
  if (!hass || !config || config.show_temperature_in_icon === false) {
    return null;
  }

  let resolution: TempResolution;
  try {
    resolution = parseTempResolution(config.temp_resolution);
  } catch {
    resolution = DEFAULT_TEMP_RESOLUTION;
  }

  const externalSensorId =
    typeof config.temperature_sensor === "string"
      ? config.temperature_sensor.trim()
      : "";

  let rawValue: unknown;
  if (externalSensorId) {
    const sensorState = hass.states?.[externalSensorId];
    if (
      !sensorState ||
      sensorState.state === "unavailable" ||
      sensorState.state === "unknown"
    ) {
      return null;
    }
    rawValue = sensorState.state;
  } else {
    const entityId = typeof config.entity === "string" ? config.entity : "";
    const entityState = entityId ? hass.states?.[entityId] : undefined;
    if (
      !entityState ||
      entityState.state === "unavailable" ||
      entityState.state === "unknown"
    ) {
      return null;
    }
    rawValue = entityState.attributes?.current_temperature;
  }

  const numericValue = parseFiniteNumber(rawValue);
  if (numericValue === null) {
    return null;
  }

  return {
    text: formatTemperature(numericValue, resolution, hass.locale),
    resolutionClass: getResolutionClass(resolution),
    isInactive: isEntityInactive(
      hass,
      typeof config.entity === "string" ? config.entity : undefined
    ),
  };
}
