import type { HassEntityStates } from "home-assistant-js-websocket";

export interface EntityRegistryDisplayEntry {
  entity_id: string;
  device_id?: string | null;
  platform?: string;
  translation_key?: string;
  disabled_by?: string | null;
}

export interface HomeAssistant {
  states: HassEntityStates;
  entities?: Record<string, EntityRegistryDisplayEntry>;
  locale?: {
    language: string;
    [key: string]: unknown;
  };
  themes?: {
    darkMode?: boolean;
    [key: string]: unknown;
  };
  user?: {
    is_admin?: boolean;
    [key: string]: unknown;
  };
  localize: (key: string, ...args: unknown[]) => string;
  formatEntityState?: (stateObj: unknown, state?: string) => string;
  callService: (
    domain: string,
    service: string,
    serviceData?: Record<string, unknown>
  ) => Promise<void>;
}

export interface LovelaceCardConfig {
  type: string;
  [key: string]: unknown;
}

export type TempResolution = 0 | 1 | 2;

export interface ClimateTileExtCardConfig extends LovelaceCardConfig {
  entity: string;
  show_temperature_in_icon?: boolean;
  temperature_sensor?: string;
  temp_resolution?: TempResolution;
}

export interface HuiTileCardElement extends HTMLElement {
  hass?: HomeAssistant;
  layout?: string;
  preview?: boolean;
  updateComplete?: Promise<boolean>;
  setConfig(config: LovelaceCardConfig): void;
  getCardSize?(): number | Promise<number>;
  getGridOptions?(): Record<string, unknown>;
}

export interface HuiTileCardEditorElement extends HTMLElement {
  hass?: HomeAssistant;
  lovelace?: unknown;
  setConfig(config: LovelaceCardConfig): void;
}

export interface CardHelpers {
  createCardElement(config: LovelaceCardConfig): HTMLElement;
  createCardFeatureElement?(config: unknown): HTMLElement;
}
