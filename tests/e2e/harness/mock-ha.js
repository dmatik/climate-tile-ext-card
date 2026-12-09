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
  `<style>:host { display: block; border-radius: 12px; background: var(--card-background-color, #fff); padding: 10px 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.08); }</style><slot></slot>`
);
defineStub(
  "ha-tile-container",
  `<style>.container { display: flex; flex-direction: column; gap: 10px; } .top { display: flex; align-items: center; gap: 12px; }</style><div class="container"><div class="top"><slot name="icon"></slot><slot name="info"></slot></div><slot name="features"></slot></div>`
);
defineStub(
  "ha-tile-icon",
  `<style>:host { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 50%; background: color-mix(in srgb, var(--tile-icon-color, #9e9e9e) 20%, transparent); color: var(--tile-icon-color, #9e9e9e); font-size: 18px; position: relative; }</style><slot name="icon"></slot><slot name="badge"></slot><slot></slot>`
);
defineStub("ha-tile-badge", `<span class="badge">🔥</span>`);
defineStub(
  "ha-tile-info",
  `<style>:host { display: flex; flex-direction: column; min-width: 0; } ::slotted([slot="primary"]) { font-weight: 500; font-size: 14px; color: var(--primary-text-color, #212121); } ::slotted([slot="secondary"]) { font-size: 12px; color: var(--secondary-text-color, #727272); }</style><slot name="primary"></slot><slot name="secondary"></slot>`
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
