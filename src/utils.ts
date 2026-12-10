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
  resolutionClass: "resolution-0" | "resolution-1" | "resolution-2";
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
  if (
    value === undefined ||
    value === null ||
    typeof value === "boolean" ||
    (typeof value === "string" && value.trim() === "")
  ) {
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
    (parsed !== 0 && parsed !== 1 && parsed !== 2)
  ) {
    throw new Error(
      "Temperature Resolution must be a number and only 0, 1, or 2"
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
  if (resolution === 0) return "resolution-0";
  if (resolution === 2) return "resolution-2";
  return "resolution-1";
}

export function formatTemperature(
  value: number,
  resolution: TempResolution
): string {
  const formatted =
    resolution === 0 ? Math.round(value).toString() : value.toFixed(resolution);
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
    text: formatTemperature(numericValue, resolution),
    resolutionClass: getResolutionClass(resolution),
    isInactive: isEntityInactive(
      hass,
      typeof config.entity === "string" ? config.entity : undefined
    ),
  };
}
