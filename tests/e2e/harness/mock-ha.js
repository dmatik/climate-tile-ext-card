// In-memory Home Assistant core Tile card & editor stub for Playwright E2E tests.

const HVAC_COLOR_VARS = {
  heat: "var(--state-climate-heat-color, #ff6f00)",
  cool: "var(--state-climate-cool-color, #2196f3)",
  auto: "var(--state-climate-auto-color, #4caf50)",
  heat_cool: "var(--state-climate-auto-color, #4caf50)",
  dry: "var(--state-climate-dry-color, #ef6c00)",
  fan_only: "var(--state-climate-fan_only-color, #00bcd4)",
  off: "var(--state-inactive-color, #9e9e9e)",
  unavailable: "var(--state-unavailable-color, #bdbdbd)",
};

const HVAC_ICON_PATHS = {
  off: "M13,3H11V13H13V3M17.83,5.17L16.41,6.59C17.99,7.86 19,9.81 19,12A7,7 0 0,1 12,19A7,7 0 0,1 5,12C5,9.81 6.01,7.86 7.58,6.58L6.17,5.17C4.23,6.82 3,9.26 3,12A9,9 0 0,0 12,21A9,9 0 0,0 21,12C21,9.26 19.77,6.82 17.83,5.17Z",
  heat: "M17.66 11.2C17.43 10.9 17.15 10.64 16.89 10.38C16.22 9.78 15.46 9.35 14.82 8.72C13.33 7.26 13 4.85 13.95 3C13 3.23 12.17 3.75 11.46 4.32C8.87 6.4 7.85 10.07 9.07 13.22C9.11 13.32 9.15 13.42 9.15 13.55C9.15 13.77 9 13.97 8.8 14.05C8.57 14.15 8.33 14.09 8.14 13.93C8.08 13.88 8.04 13.83 8 13.76C6.87 12.33 6.69 10.28 7.45 8.64C5.78 10 4.87 12.3 5 14.47C5.06 14.97 5.12 15.47 5.29 15.97C5.43 16.57 5.7 17.17 6 17.7C7.08 19.43 8.95 20.67 10.96 20.92C13.1 21.19 15.39 20.8 17.03 19.32C18.86 17.66 19.5 15 18.56 12.72L18.43 12.46C18.22 12 17.66 11.2 17.66 11.2M14.5 17.5C14.22 17.74 13.76 18 13.4 18.1C12.28 18.5 11.16 17.94 10.5 17.28C11.69 17 12.4 16.12 12.61 15.23C12.78 14.43 12.46 13.77 12.33 13C12.21 12.26 12.23 11.63 12.5 10.94C12.69 11.32 12.89 11.7 13.13 12C13.9 13 15.11 13.44 15.37 14.8C15.41 14.94 15.43 15.08 15.43 15.23C15.46 16.05 15.1 16.95 14.5 17.5Z",
  cool: "M20.79,13.95L18.46,14.57L16.46,13.44V10.56L18.46,9.43L20.79,10.05L21.31,8.12L19.54,7.65L20,5.88L18.07,5.36L17.45,7.69L15.45,8.82L13,7.38V5.12L14.71,3.41L13.29,2L12,3.29L10.71,2L9.29,3.41L11,5.12V7.38L8.55,8.82L6.55,7.69L5.93,5.36L4,5.88L4.46,7.65L2.69,8.12L3.21,10.05L5.54,9.43L7.54,10.56V13.44L5.54,14.57L3.21,13.95L2.69,15.88L4.46,16.35L4,18.12L5.93,18.64L6.55,16.31L8.55,15.18L11,16.62V18.88L9.29,20.59L10.71,22L12,20.71L13.29,22L14.71,20.59L13,18.88V16.62L15.45,15.18L17.45,16.31L18.07,18.64L20,18.12L19.54,16.35L21.31,15.88L20.79,13.95M9.5,10.56L12,9.11L14.5,10.56V13.44L12,14.89L9.5,13.44V10.56Z",
  auto: "M12,6V9L16,5L12,1V4A8,8 0 0,0 4,12C4,13.57 4.46,15.03 5.24,16.26L6.7,14.8C6.25,13.97 6,13 6,12A6,6 0 0,1 12,6M18.76,7.74L17.3,9.2C17.74,10.04 18,11 18,12A6,6 0 0,1 12,18V15L8,19L12,23V20A8,8 0 0,0 20,12C20,10.43 19.54,8.97 18.76,7.74Z",
  heat_cool: "M12,6V9L16,5L12,1V4A8,8 0 0,0 4,12C4,13.57 4.46,15.03 5.24,16.26L6.7,14.8C6.25,13.97 6,13 6,12A6,6 0 0,1 12,6M18.76,7.74L17.3,9.2C17.74,10.04 18,11 18,12A6,6 0 0,1 12,18V15L8,19L12,23V20A8,8 0 0,0 20,12C20,10.43 19.54,8.97 18.76,7.74Z",
  dry: "M12,3.25C12,3.25 6,10 6,14C6,17.32 8.69,20 12,20A6,6 0 0,0 18,14C18,10 12,3.25 12,3.25M14.47,9.97L15.53,11.03L9.53,17.03L8.47,15.97M9.75,10A1.25,1.25 0 0,1 11,11.25A1.25,1.25 0 0,1 9.75,12.5A1.25,1.25 0 0,1 8.5,11.25A1.25,1.25 0 0,1 9.75,10M14.25,14.5A1.25,1.25 0 0,1 15.5,15.75A1.25,1.25 0 0,1 14.25,17A1.25,1.25 0 0,1 13,15.75A1.25,1.25 0 0,1 14.25,14.5Z",
  fan_only: "M12,11A1,1 0 0,0 11,12A1,1 0 0,0 12,13A1,1 0 0,0 13,12A1,1 0 0,0 12,11M12.5,2C17,2 17.11,5.57 14.75,6.75C13.76,7.24 13.32,8.29 13.13,9.22C13.61,9.42 14.03,9.73 14.35,10.13C18.05,8.13 22.03,8.92 22.03,12.5C22.03,17 18.46,17.1 17.28,14.73C16.78,13.74 15.72,13.3 14.79,13.11C14.59,13.59 14.28,14 13.88,14.34C15.87,18.03 15.08,22 11.5,22C7,22 6.91,18.42 9.27,17.24C10.25,16.75 10.69,15.71 10.89,14.79C10.4,14.59 9.97,14.27 9.65,13.87C5.96,15.85 2,15.07 2,11.5C2,7 5.56,6.89 6.74,9.26C7.24,10.25 8.29,10.68 9.22,10.87C9.41,10.39 9.73,9.97 10.14,9.65C8.15,5.96 8.94,2 12.5,2Z",
};

function svgIcon(pathData, size = 20) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="${pathData}"></path></svg>`;
}

function defineStub(tag, renderHtml) {
  if (customElements.get(tag)) return;
  customElements.define(
    tag,
    class extends HTMLElement {
      connectedCallback() {
        if (renderHtml && !this.shadowRoot) {
          const shadow = this.attachShadow({ mode: "open" });
          shadow.innerHTML = renderHtml;
        }
      }
    }
  );
}

defineStub(
  "ha-card",
  `<style>
    :host {
      display: block;
      border-radius: var(--ha-card-border-radius, 12px);
      background: var(--ha-card-background, var(--card-background-color, #fff));
      border-width: var(--ha-card-border-width, 1px);
      border-style: solid;
      border-color: var(--ha-card-border-color, var(--divider-color, #e0e0e0));
      box-shadow: var(--ha-card-box-shadow, none);
      box-sizing: border-box;
      overflow: hidden;
    }
  </style><slot></slot>`
);
defineStub(
  "ha-tile-container",
  `<style>
    .container { display: flex; flex-direction: column; }
    .top { display: flex; align-items: center; gap: 10px; padding: 10px; min-height: 56px; box-sizing: border-box; }
    ::slotted([slot="features"]) { display: flex; flex-direction: column; gap: 12px; padding: 0 12px 12px 12px; }
  </style><div class="container"><div class="top"><slot name="icon"></slot><slot name="info"></slot></div><slot name="features"></slot></div>`
);
defineStub(
  "ha-tile-icon",
  `<style>:host { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: 36px; height: 36px; border-radius: 50%; background: color-mix(in srgb, var(--tile-icon-color, #9e9e9e) 20%, transparent); color: var(--tile-icon-color, #9e9e9e); font-size: 18px; position: relative; }</style><slot name="icon"></slot><slot name="badge"></slot><slot></slot>`
);
defineStub("ha-tile-badge", `<span class="badge">🔥</span>`);
defineStub(
  "ha-tile-info",
  `<style>:host { display: flex; flex-direction: column; justify-content: center; min-width: 0; gap: 2px; } ::slotted([slot="primary"]) { font-weight: 500; font-size: 14px; line-height: 20px; color: var(--primary-text-color, #212121); } ::slotted([slot="secondary"]) { font-weight: 400; font-size: 12px; line-height: 16px; color: var(--secondary-text-color, #727272); }</style><slot name="primary"></slot><slot name="secondary"></slot>`
);
defineStub("ha-state-icon", `<span aria-hidden="true">❄</span>`);
defineStub("ha-icon", `<slot></slot>`);
defineStub("ha-form", `<div class="ha-form-stub"></div>`);
defineStub(
  "ha-expansion-panel",
  `<div class="panel"><slot name="leading-icon"></slot><slot></slot></div>`
);

if (!customElements.get("hui-tile-card-editor")) {
  customElements.define(
    "hui-tile-card-editor",
    class extends HTMLElement {
      setConfig(config) {
        this._config = config;
        if (!this.shadowRoot) {
          this.attachShadow({ mode: "open" });
        }
        this.shadowRoot.innerHTML = `<div class="core-tile-editor">Core Tile Editor: ${config?.entity ?? ""}</div>`;
      }
    }
  );
}

if (!customElements.get("hui-tile-card")) {
  customElements.define(
    "hui-tile-card",
    class extends HTMLElement {
      static getConfigElement() {
        return document.createElement("hui-tile-card-editor");
      }

      set hass(val) {
        this._hass = val;
        this._render();
      }
      get hass() {
        return this._hass;
      }

      setConfig(config) {
        this._config = config;
        this._render();
      }

      getCardSize() {
        return Array.isArray(this._config?.features) &&
          this._config.features.length > 0
          ? 2
          : 1;
      }

      getGridOptions() {
        const rows = this.getCardSize();
        return { columns: 6, rows, min_columns: 6, min_rows: rows };
      }

      _render() {
        if (!this.shadowRoot) {
          this.attachShadow({ mode: "open" });
        }
        const entityId = this._config?.entity || "";
        const stateObj = this._hass?.states?.[entityId];
        const state = stateObj?.state || "off";
        const friendlyName =
          this._config?.name ||
          stateObj?.attributes?.friendly_name ||
          entityId;
        const targetTemp = stateObj?.attributes?.temperature;
        const secondary =
          state === "off" || state === "unavailable"
            ? state
            : `${state} · ${targetTemp ?? ""}°C`;
        const color = HVAC_COLOR_VARS[state] || "var(--state-inactive-color)";

        let card = this.shadowRoot.querySelector("ha-card");
        if (!card) {
          card = document.createElement("ha-card");
          const container = document.createElement("ha-tile-container");
          const tileIcon = document.createElement("ha-tile-icon");
          tileIcon.setAttribute("slot", "icon");
          const stateIcon = document.createElement("ha-state-icon");
          stateIcon.setAttribute("slot", "icon");
          tileIcon.appendChild(stateIcon);
          const badge = document.createElement("ha-tile-badge");
          badge.setAttribute("slot", "badge");
          tileIcon.appendChild(badge);

          const tileInfo = document.createElement("ha-tile-info");
          tileInfo.setAttribute("slot", "info");
          const primary = document.createElement("span");
          primary.setAttribute("slot", "primary");
          const sec = document.createElement("span");
          sec.setAttribute("slot", "secondary");
          tileInfo.appendChild(primary);
          tileInfo.appendChild(sec);

          container.appendChild(tileIcon);
          container.appendChild(tileInfo);
          card.appendChild(container);
          this.shadowRoot.appendChild(card);
        }

        const tileIcon = card.querySelector("ha-tile-icon");
        tileIcon.style.setProperty("--tile-icon-color", color);
        card.querySelector('[slot="primary"]').textContent = friendlyName;
        card.querySelector('[slot="secondary"]').textContent = secondary;

        const container = card.querySelector("ha-tile-container");
        let featuresHost = container.querySelector('[slot="features"]');
        const features = Array.isArray(this._config?.features)
          ? this._config.features
          : [];
        if (features.length > 0) {
          if (!featuresHost) {
            featuresHost = document.createElement("div");
            featuresHost.setAttribute("slot", "features");
            container.appendChild(featuresHost);
          }
          featuresHost.innerHTML = this._renderFeaturesHtml(
            features,
            stateObj,
            color
          );
        } else if (featuresHost) {
          featuresHost.remove();
        }
      }

      _renderFeaturesHtml(features, stateObj, activeColor) {
        const state = stateObj?.state || "off";
        const targetTemp = stateObj?.attributes?.temperature ?? 24;
        const hvacModes = stateObj?.attributes?.hvac_modes || [
          "off",
          "heat",
          "cool",
          "heat_cool",
          "dry",
          "fan_only",
        ];

        const featureStyles = `
          <style>
            .ha-feature-row {
              height: 42px;
              border-radius: 12px;
              display: flex;
              align-items: center;
              overflow: hidden;
              background: rgba(var(--rgb-primary-text-color, 33, 33, 33), 0.05);
            }
            .ha-feature-temp {
              justify-content: space-between;
              padding: 0 4px;
              gap: 4px;
            }
            .ha-feature-temp-btn {
              width: 34px;
              height: 34px;
              border-radius: 10px;
              display: flex;
              align-items: center;
              justify-content: center;
              color: var(--primary-text-color, #212121);
            }
            .ha-feature-temp-value {
              font-size: 14px;
              font-weight: 500;
              color: var(--primary-text-color, #212121);
              font-variant-numeric: tabular-nums;
            }
            .ha-feature-hvac-modes {
              padding: 4px;
              gap: 4px;
              box-sizing: border-box;
            }
            .ha-hvac-mode-btn {
              flex: 1;
              height: 100%;
              border-radius: 8px;
              display: flex;
              align-items: center;
              justify-content: center;
              color: var(--primary-text-color, #212121);
            }
            .ha-hvac-mode-btn.active {
              background: ${activeColor};
              color: #ffffff;
            }
          </style>
        `;

        const blocks = features.map((feat) => {
          if (feat?.type === "target-temperature") {
            return `
              <div class="ha-feature-row ha-feature-temp">
                <div class="ha-feature-temp-btn">${svgIcon("M19,13H5V11H19V13Z", 18)}</div>
                <div class="ha-feature-temp-value">${targetTemp}°C</div>
                <div class="ha-feature-temp-btn">${svgIcon("M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z", 18)}</div>
              </div>
            `;
          }
          if (feat?.type === "climate-hvac-modes") {
            const buttons = hvacModes
              .map((mode) => {
                const pathData = HVAC_ICON_PATHS[mode] || HVAC_ICON_PATHS.off;
                const isActive = mode === state;
                return `<div class="ha-hvac-mode-btn${isActive ? " active" : ""}">${svgIcon(pathData, 18)}</div>`;
              })
              .join("");
            return `<div class="ha-feature-row ha-feature-hvac-modes">${buttons}</div>`;
          }
          return "";
        });

        return featureStyles + blocks.join("");
      }
    }
  );
}

window.loadCardHelpers = async () => ({
  createCardElement: (config) => {
    const el = document.createElement("hui-tile-card");
    el.setConfig(config);
    return el;
  },
});

window.__createHass = (overrides = {}) => ({
  locale: { language: "en" },
  themes: { darkMode: false },
  localize: (k) =>
    k === "ui.panel.lovelace.editor.card.config.optional" ? "Optional" : k,
  callService: async () => undefined,
  states: {
    "climate.living_room": {
      entity_id: "climate.living_room",
      state: "heat",
      attributes: {
        friendly_name: "Living Room AC",
        current_temperature: 22.4,
        temperature: 24,
      },
    },
    "sensor.living_room_temperature": {
      entity_id: "sensor.living_room_temperature",
      state: "21.85",
      attributes: {
        friendly_name: "Living Room Temp",
        device_class: "temperature",
        unit_of_measurement: "°C",
      },
    },
  },
  ...overrides,
});
