import type { HomeAssistant, LovelaceCardConfig } from "../../src/types";

export const HVAC_STATE_COLORS: Record<string, string> = {
  heat: "rgb(255, 111, 0)",
  cool: "rgb(33, 150, 243)",
  auto: "rgb(76, 175, 80)",
  heat_cool: "rgb(76, 175, 80)",
  dry: "rgb(239, 108, 0)",
  fan_only: "rgb(0, 188, 212)",
  off: "var(--state-inactive-color)",
  unavailable: "var(--state-unavailable-color)",
};

export function createMockHass(
  overrides: Partial<HomeAssistant> = {}
): HomeAssistant {
  return {
    locale: { language: "en" },
    themes: { darkMode: false },
    user: { is_admin: true },
    localize: (key: string) => {
      if (key === "ui.panel.lovelace.editor.card.config.optional") {
        return "Optional";
      }
      return key;
    },
    callService: async () => undefined,
    states: {
      "climate.living_room": {
        entity_id: "climate.living_room",
        state: "heat",
        attributes: {
          friendly_name: "Living Room AC",
          current_temperature: 22.4,
          temperature: 24,
          hvac_modes: ["off", "heat", "cool", "auto"],
          hvac_action: "heating",
        },
        last_changed: "2026-01-01T00:00:00Z",
        last_updated: "2026-01-01T00:00:00Z",
        context: { id: "1", parent_id: null, user_id: null },
      },
      "sensor.living_room_temperature": {
        entity_id: "sensor.living_room_temperature",
        state: "21.85",
        attributes: {
          friendly_name: "Living Room Temp",
          device_class: "temperature",
          unit_of_measurement: "°C",
        },
        last_changed: "2026-01-01T00:00:00Z",
        last_updated: "2026-01-01T00:00:00Z",
        context: { id: "2", parent_id: null, user_id: null },
      },
    },
    ...overrides,
  };
}

export function registerMockCoreTileElements(): void {
  if (!customElements.get("hui-tile-card-editor")) {
    class MockHuiTileCardEditor extends HTMLElement {
      hass?: HomeAssistant;
      lovelace?: unknown;
      config?: LovelaceCardConfig;
      setConfig(config: LovelaceCardConfig) {
        this.config = config;
      }
    }
    customElements.define("hui-tile-card-editor", MockHuiTileCardEditor);
  }

  if (!customElements.get("hui-tile-card")) {
    class MockHuiTileCard extends HTMLElement {
      private _hass?: HomeAssistant;
      private _config?: LovelaceCardConfig;
      layout?: string;
      preview?: boolean;
      updateComplete = Promise.resolve(true);

      static getConfigElement() {
        return document.createElement("hui-tile-card-editor");
      }

      set hass(val: HomeAssistant | undefined) {
        this._hass = val;
        this._renderMock();
      }
      get hass() {
        return this._hass;
      }

      setConfig(config: LovelaceCardConfig) {
        this._config = config;
        this._renderMock();
      }

      getConfig() {
        return this._config;
      }

      getCardSize() {
        const features = this._config?.features;
        return Array.isArray(features) && features.length > 0 ? 2 : 1;
      }

      getGridOptions() {
        const rows = this.getCardSize();
        return { columns: 6, rows, min_columns: 6, min_rows: rows };
      }

      private _renderMock() {
        if (!this.shadowRoot) {
          this.attachShadow({ mode: "open" });
        }
        const shadow = this.shadowRoot!;
        const stateObj =
          this._hass?.states?.[String(this._config?.entity ?? "")];
        const state = stateObj?.state ?? "off";
        const color = HVAC_STATE_COLORS[state] ?? "var(--state-inactive-color)";

        let tileIcon = shadow.querySelector("ha-tile-icon");
        if (!tileIcon) {
          const card = document.createElement("ha-card");
          const container = document.createElement("ha-tile-container");
          tileIcon = document.createElement("ha-tile-icon");
          tileIcon.setAttribute("slot", "icon");
          const stateIcon = document.createElement("ha-state-icon");
          stateIcon.setAttribute("slot", "icon");
          tileIcon.appendChild(stateIcon);
          container.appendChild(tileIcon);
          card.appendChild(container);
          shadow.appendChild(card);
        }
        (tileIcon as HTMLElement).style.setProperty("--tile-icon-color", color);
      }
    }
    customElements.define("hui-tile-card", MockHuiTileCard);
  }

  (window as unknown as { loadCardHelpers?: unknown }).loadCardHelpers =
    async () => ({
      createCardElement: (config: LovelaceCardConfig) => {
        const el = document.createElement("hui-tile-card") as HTMLElement & {
          setConfig: (c: LovelaceCardConfig) => void;
        };
        el.setConfig(config);
        return el;
      },
    });
}
