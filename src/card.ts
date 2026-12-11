import { html, LitElement, nothing, PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import styles, {
  INJECTED_ICON_STYLES,
  INJECTED_TILE_ICON_SHADOW_STYLES,
} from "./card.styles";
import { createCoreTileCard, isCoreTileCardLoaded } from "./ha-tile-loader";
import type {
  ClimateTileExtCardConfig,
  HomeAssistant,
  HuiTileCardElement,
  LovelaceCardConfig,
} from "./types";
import {
  CARD_TYPE,
  DEFAULT_TEMP_RESOLUTION,
  parseTempResolution,
  resolveTemperatureDisplay,
  stripCustomConfig,
} from "./utils";

const INJECTED_STYLE_ATTR = "data-climate-tile-ext-style";
const TEMP_ACTIVE_ATTR = "data-climate-tile-ext-temp";
const TEMP_SPAN_CLASS = "climate-tile-ext-temp";

export class ClimateTileExtCard extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @property({ attribute: false }) config?: ClimateTileExtCardConfig;
  @property({ attribute: false }) layout?: string;
  @property({ type: Boolean }) preview = false;

  @state() private _tileCard: HuiTileCardElement | null = null;

  private static readonly _MAX_TILE_INIT_RETRIES = 3;

  private _tileInitPromise?: Promise<void>;
  private _tileInitRetries = 0;
  private _whenDefinedHooked = false;
  private _tileObserver?: MutationObserver;
  private _syncScheduled = false;
  private _lastSyncedConfig?: ClimateTileExtCardConfig;
  private _lastSyncedEntityState?: unknown;
  private _lastSyncedSensorState?: unknown;

  static styles = styles;

  static getConfigElement(): HTMLElement {
    return document.createElement("climate-tile-ext-card-editor");
  }

  static getStubConfig(
    hass?: HomeAssistant,
    entities?: string[]
  ): ClimateTileExtCardConfig {
    const candidates =
      Array.isArray(entities) && entities.length > 0
        ? entities
        : Object.keys(hass?.states ?? {});
    const climateEntities = candidates.filter((id) =>
      id.startsWith("climate.")
    );
    const defaultEntity = climateEntities[0] ?? "climate.living_room";

    return {
      type: CARD_TYPE,
      entity: defaultEntity,
      show_temperature_in_icon: true,
      temp_resolution: DEFAULT_TEMP_RESOLUTION,
    };
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (this.config && !this._tileCard) {
      this._ensureTileCard();
    } else if (this._tileCard) {
      this._attachObserver();
      this._scheduleSync();
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._disconnectObserver();
  }

  setConfig(config: LovelaceCardConfig): void {
    if (!config?.entity || typeof config.entity !== "string") {
      throw new Error("You need to define an entity");
    }

    const tempResolution = parseTempResolution(config.temp_resolution);
    const temperatureSensor =
      typeof config.temperature_sensor === "string"
        ? config.temperature_sensor.trim()
        : undefined;

    const normalizedConfig: ClimateTileExtCardConfig = {
      ...config,
      entity: config.entity,
      show_temperature_in_icon: config.show_temperature_in_icon !== false,
      temp_resolution: tempResolution,
    };

    if (temperatureSensor) {
      normalizedConfig.temperature_sensor = temperatureSensor;
    } else if ("temperature_sensor" in normalizedConfig) {
      delete normalizedConfig.temperature_sensor;
    }

    this.config = normalizedConfig;
    this._tileInitRetries = 0;

    if (this._tileCard) {
      this._tileCard.setConfig(stripCustomConfig(normalizedConfig));
      this._syncTileProperties();
      this._scheduleSync();
    } else if (isCoreTileCardLoaded()) {
      const card = document.createElement("hui-tile-card") as HuiTileCardElement;
      if (typeof card.setConfig === "function") {
        card.setConfig(stripCustomConfig(normalizedConfig));
        this._tileCard = card;
        this._syncTileProperties();
        if (this.isConnected) {
          this._attachObserver();
          this._scheduleSync();
        }
      } else if (this.isConnected) {
        this._ensureTileCard();
      }
    } else if (this.isConnected) {
      this._ensureTileCard();
    }
  }

  protected updated(changedProperties: PropertyValues): void {
    if (
      this.isConnected &&
      this.config &&
      !this._tileCard &&
      !this._tileInitPromise &&
      (changedProperties.has("config") ||
        this._tileInitRetries < ClimateTileExtCard._MAX_TILE_INIT_RETRIES)
    ) {
      this._ensureTileCard();
    }
    if (this._tileCard) {
      this._syncTileProperties();
      if (!this._tileObserver && this._tileCard.shadowRoot && this.isConnected) {
        this._attachObserver();
      }
      if (this._shouldSyncTemperature(changedProperties)) {
        this._scheduleSync();
      }
    }
  }

  private _ensureTileCard(): void {
    if (this._tileInitPromise || this._tileCard || !this.config) {
      return;
    }

    const initialConfig = stripCustomConfig(this.config);
    this._tileInitPromise = (async () => {
      try {
        const card = await createCoreTileCard(initialConfig);
        if (
          !card ||
          !this.isConnected ||
          typeof card.setConfig !== "function"
        ) {
          return;
        }
        if (this.config) {
          card.setConfig(stripCustomConfig(this.config));
        }
        this._tileCard = card;
        this._tileInitRetries = 0;
        this._syncTileProperties();
        this._attachObserver();
        this._scheduleSync();
      } catch {
        // Ignore initialization errors
      } finally {
        this._tileInitPromise = undefined;
        if (!this._tileCard) {
          this._tileInitRetries += 1;
          this._hookWhenDefinedRetry();
        }
      }
    })();
  }

  private _hookWhenDefinedRetry(): void {
    if (
      this._whenDefinedHooked ||
      isCoreTileCardLoaded() ||
      typeof customElements === "undefined" ||
      typeof customElements.whenDefined !== "function"
    ) {
      return;
    }
    this._whenDefinedHooked = true;
    customElements
      .whenDefined("hui-tile-card")
      .then(() => {
        if (this.isConnected && this.config && !this._tileCard) {
          this._ensureTileCard();
        }
      })
      .catch(() => undefined);
  }

  private _shouldSyncTemperature(changedProperties: PropertyValues): boolean {
    if (
      changedProperties.has("config") ||
      changedProperties.has("_tileCard")
    ) {
      return true;
    }
    const entityId = this.config?.entity;
    const sensorId = this.config?.temperature_sensor;
    const entityState = entityId ? this.hass?.states?.[entityId] : undefined;
    const sensorState = sensorId ? this.hass?.states?.[sensorId] : undefined;
    return (
      this.config !== this._lastSyncedConfig ||
      entityState !== this._lastSyncedEntityState ||
      sensorState !== this._lastSyncedSensorState
    );
  }

  private _syncTileProperties(): void {
    if (!this._tileCard) return;
    if (this.hass !== undefined) {
      this._tileCard.hass = this.hass;
    }
    if (this.layout !== undefined) {
      this._tileCard.layout = this.layout;
    }
    this._tileCard.preview = this.preview;
  }

  private _attachObserver(): void {
    this._disconnectObserver();
    const shadow = this._tileCard?.shadowRoot;
    if (!shadow || typeof MutationObserver === "undefined") {
      return;
    }
    this._tileObserver = new MutationObserver(() => {
      this._syncTemperatureIcon();
    });
    this._tileObserver.observe(shadow, {
      childList: true,
      subtree: true,
    });
  }

  private _disconnectObserver(): void {
    if (this._tileObserver) {
      this._tileObserver.disconnect();
      this._tileObserver = undefined;
    }
  }

  private _scheduleSync(): void {
    if (this._syncScheduled) return;
    this._syncScheduled = true;

    const tileCard = this._tileCard;
    const waitForUpdate = tileCard?.updateComplete ?? Promise.resolve(true);

    (async () => {
      try {
        await Promise.resolve(waitForUpdate);
      } catch {
        // Ignore updateComplete errors
      } finally {
        this._syncScheduled = false;
        if (this.isConnected) {
          this._syncTemperatureIcon();
        }
      }
    })();
  }

  private _syncTemperatureIcon(): void {
    const shadow = this._tileCard?.shadowRoot;
    if (!shadow) return;

    if (!this._tileObserver && this.isConnected) {
      this._attachObserver();
    }

    if (!shadow.querySelector(`style[${INJECTED_STYLE_ATTR}]`)) {
      const styleEl = document.createElement("style");
      styleEl.setAttribute(INJECTED_STYLE_ATTR, "");
      styleEl.textContent = INJECTED_ICON_STYLES;
      shadow.appendChild(styleEl);
    }

    const tileIcon = shadow.querySelector("ha-tile-icon");
    if (!tileIcon) return;

    if (
      tileIcon.shadowRoot &&
      !tileIcon.shadowRoot.querySelector(`style[${INJECTED_STYLE_ATTR}]`)
    ) {
      const iconStyleEl = document.createElement("style");
      iconStyleEl.setAttribute(INJECTED_STYLE_ATTR, "");
      iconStyleEl.textContent = INJECTED_TILE_ICON_SHADOW_STYLES;
      tileIcon.shadowRoot.appendChild(iconStyleEl);
    }

    const entityId = this.config?.entity;
    const sensorId = this.config?.temperature_sensor;
    this._lastSyncedConfig = this.config;
    this._lastSyncedEntityState = entityId
      ? this.hass?.states?.[entityId]
      : undefined;
    this._lastSyncedSensorState = sensorId
      ? this.hass?.states?.[sensorId]
      : undefined;

    const display = resolveTemperatureDisplay(this.hass, this.config);
    const existingSpan = tileIcon.querySelector(
      `:scope > span.${TEMP_SPAN_CLASS}[slot="icon"]`
    ) as HTMLSpanElement | null;

    if (!display) {
      if (tileIcon.hasAttribute(TEMP_ACTIVE_ATTR)) {
        tileIcon.removeAttribute(TEMP_ACTIVE_ATTR);
      }
      if (existingSpan) {
        existingSpan.remove();
      }
      return;
    }

    if (!tileIcon.hasAttribute(TEMP_ACTIVE_ATTR)) {
      tileIcon.setAttribute(TEMP_ACTIVE_ATTR, "");
    }

    const isCompact =
      (display.resolutionClass === "resolution-0" &&
        display.text.length >= 4) ||
      (display.resolutionClass === "resolution-1" && display.text.length >= 6);
    const classList = [TEMP_SPAN_CLASS, display.resolutionClass];
    if (isCompact) {
      classList.push("compact");
    }
    if (display.isInactive) {
      classList.push("inactive");
    }
    const expectedClass = classList.join(" ");
    if (existingSpan) {
      if (existingSpan.className !== expectedClass) {
        existingSpan.className = expectedClass;
      }
      if (existingSpan.textContent !== display.text) {
        existingSpan.textContent = display.text;
      }
    } else {
      const span = document.createElement("span");
      span.setAttribute("slot", "icon");
      span.setAttribute("aria-hidden", "true");
      span.className = expectedClass;
      span.textContent = display.text;
      tileIcon.appendChild(span);
    }
  }

  render() {
    if (!this._tileCard) {
      return nothing;
    }
    return html`${this._tileCard}`;
  }

  private _getFallbackRows(): number {
    const isVertical = Boolean(this.config?.vertical);
    const features = this.config?.features;
    const featureCount = Array.isArray(features) ? features.length : 0;
    const isInline =
      !isVertical && this.config?.features_position === "inline";
    return (isVertical ? 2 : 1) + (isInline ? 0 : featureCount);
  }

  getCardSize(): number | Promise<number> {
    if (this._tileCard?.getCardSize) {
      return this._tileCard.getCardSize();
    }
    return this._getFallbackRows();
  }

  getGridOptions(): Record<string, unknown> {
    if (this._tileCard?.getGridOptions) {
      return this._tileCard.getGridOptions();
    }
    const isVertical = Boolean(this.config?.vertical);
    const columns = isVertical ? 3 : 6;
    const rows = this._getFallbackRows();
    return {
      columns,
      rows,
      min_columns: columns,
      min_rows: rows,
    };
  }
}
