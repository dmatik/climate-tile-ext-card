import { html, LitElement, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import styles from "./editor.styles";
import { createCoreTileCardEditor } from "./ha-tile-loader";
import { localizeField, withOptional } from "./localize";
import type {
  ClimateTileExtCardConfig,
  HomeAssistant,
  HuiTileCardEditorElement,
  LovelaceCardConfig,
} from "./types";
import {
  CARD_TYPE,
  DEFAULT_TEMP_RESOLUTION,
  parseTempResolution,
  stripCustomConfig,
} from "./utils";

const fireEvent = (
  node: HTMLElement,
  type: string,
  detail: unknown,
  options: { bubbles?: boolean; cancelable?: boolean; composed?: boolean } = {}
): CustomEvent => {
  const event = new CustomEvent(type, {
    bubbles: options.bubbles === undefined ? true : options.bubbles,
    cancelable: Boolean(options.cancelable),
    composed: options.composed === undefined ? true : options.composed,
    detail,
  });

  node.dispatchEvent(event);
  return event;
};

export class ClimateTileExtCardEditor extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @property({ attribute: false }) public lovelace?: unknown;

  @state() private _config?: ClimateTileExtCardConfig;
  @state() private _coreEditor: HuiTileCardEditorElement | null = null;

  private _coreEditorInitPromise?: Promise<void>;
  private _coreListenerAttached = false;
  private _schemaCache?: {
    key: string;
    schema: Array<Record<string, unknown>>;
  };

  static styles = styles;

  connectedCallback(): void {
    super.connectedCallback();
    this._attachCoreEditorListener();
    this._ensureCoreEditor();
  }

  setConfig(config: LovelaceCardConfig): void {
    const safeConfig =
      config && typeof config === "object"
        ? config
        : ({ type: CARD_TYPE } as LovelaceCardConfig);

    let tempResolution = DEFAULT_TEMP_RESOLUTION;
    try {
      tempResolution = parseTempResolution(safeConfig.temp_resolution);
    } catch {
      tempResolution = DEFAULT_TEMP_RESOLUTION;
    }

    this._config = {
      ...safeConfig,
      entity: typeof safeConfig.entity === "string" ? safeConfig.entity : "",
      show_temperature_in_icon: safeConfig.show_temperature_in_icon !== false,
      temp_resolution: tempResolution,
    };

    if (this._coreEditor) {
      this._coreEditor.setConfig(stripCustomConfig(this._config));
      this._syncCoreEditorProps();
    } else if (this.isConnected) {
      this._ensureCoreEditor();
    }
  }

  private _ensureCoreEditor(): void {
    if (this._coreEditorInitPromise || this._coreEditor) {
      return;
    }

    this._coreEditorInitPromise = (async () => {
      try {
        const editor = await createCoreTileCardEditor();
        if (!editor || !this.isConnected) {
          return;
        }
        this._coreEditor = editor;
        this._attachCoreEditorListener();
        if (this._config) {
          editor.setConfig(stripCustomConfig(this._config));
        }
        this._syncCoreEditorProps();
      } catch {
        // Ignore initialization errors
      } finally {
        this._coreEditorInitPromise = undefined;
      }
    })();
  }

  private _syncCoreEditorProps(): void {
    if (!this._coreEditor) return;
    if (this.hass !== undefined) {
      this._coreEditor.hass = this.hass;
    }
    if (this.lovelace !== undefined) {
      this._coreEditor.lovelace = this.lovelace;
    }
  }

  protected updated(): void {
    this._syncCoreEditorProps();
  }

  // Note: Do NOT detach listeners on disconnectedCallback(). Home Assistant
  // disconnects the card editor while a feature sub-element editor is open,
  // but keeps its direct `config-changed` listener on this element and invokes
  // `this._coreEditor`'s `saveConfig` closure while disconnected. Keeping our
  // interceptor attached ensures `type: "tile"` never leaks out of shadowRoot.
  private _attachCoreEditorListener(): void {
    if (!this._coreEditor || this._coreListenerAttached) {
      return;
    }
    this._coreEditor.addEventListener(
      "config-changed",
      this._handleCoreConfigChanged
    );
    this._coreEditor.addEventListener(
      "edit-sub-element",
      this._handleCoreEditSubElement
    );
    this._coreListenerAttached = true;
  }

  private _getExtensionSchema(): Array<Record<string, unknown>> {
    const showTemp = this._config?.show_temperature_in_icon !== false;
    const cacheKey = `${this.hass?.locale?.language ?? ""}|${showTemp}`;
    if (this._schemaCache?.key === cacheKey) {
      return this._schemaCache.schema;
    }

    const innerSchema: Array<Record<string, unknown>> = [
      {
        name: "show_temperature_in_icon",
        selector: { boolean: {} },
      },
    ];

    if (showTemp) {
      innerSchema.push(
        {
          name: "temperature_sensor",
          selector: {
            entity: {
              domain: ["sensor"],
            },
          },
        },
        {
          name: "temp_resolution",
          selector: {
            number: {
              min: 0,
              max: 1,
              step: 1,
              mode: "slider",
            },
          },
        }
      );
    }

    const schema: Array<Record<string, unknown>> = [
      {
        name: "temperature_display",
        type: "expandable",
        title: localizeField(this.hass, "temperature_display"),
        icon: "mdi:thermometer",
        expanded: true,
        flatten: true,
        schema: innerSchema,
      },
    ];

    this._schemaCache = { key: cacheKey, schema };
    return schema;
  }

  private _handleExtensionValueChanged = (ev: CustomEvent): void => {
    ev.stopPropagation();
    const raw = (ev.detail?.value ?? {}) as Record<string, unknown>;
    const prevConfig = this._config ?? { type: CARD_TYPE, entity: "" };
    const showTemp =
      typeof raw.show_temperature_in_icon === "boolean"
        ? raw.show_temperature_in_icon
        : prevConfig.show_temperature_in_icon !== false;

    let tempResolution = prevConfig.temp_resolution ?? DEFAULT_TEMP_RESOLUTION;
    if (showTemp && "temp_resolution" in raw) {
      try {
        tempResolution = parseTempResolution(raw.temp_resolution);
      } catch {
        tempResolution = prevConfig.temp_resolution ?? DEFAULT_TEMP_RESOLUTION;
      }
    }

    const nextConfig: ClimateTileExtCardConfig = {
      ...prevConfig,
      ...raw,
      type: CARD_TYPE,
      show_temperature_in_icon: showTemp,
      temp_resolution: tempResolution,
    };

    if (showTemp) {
      const sensor =
        typeof raw.temperature_sensor === "string"
          ? raw.temperature_sensor.trim()
          : "";
      if (sensor) {
        nextConfig.temperature_sensor = sensor;
      } else {
        delete nextConfig.temperature_sensor;
      }
    } else if (
      nextConfig.temperature_sensor == null ||
      (typeof nextConfig.temperature_sensor === "string" &&
        nextConfig.temperature_sensor.trim() === "")
    ) {
      delete nextConfig.temperature_sensor;
    }

    this._config = nextConfig;
    fireEvent(this, "config-changed", { config: nextConfig });
  };

  private _mergeCoreConfig(
    coreConfig: LovelaceCardConfig
  ): ClimateTileExtCardConfig {
    const merged: ClimateTileExtCardConfig = {
      ...coreConfig,
      type: CARD_TYPE,
      entity:
        typeof coreConfig.entity === "string"
          ? coreConfig.entity
          : this._config?.entity ?? "",
      show_temperature_in_icon:
        this._config?.show_temperature_in_icon !== false,
      temp_resolution:
        this._config?.temp_resolution ?? DEFAULT_TEMP_RESOLUTION,
    };

    if (this._config?.temperature_sensor) {
      merged.temperature_sensor = this._config.temperature_sensor;
    }

    return merged;
  }

  private _handleCoreConfigChanged = (ev: Event): void => {
    ev.stopPropagation();
    const customEv = ev as CustomEvent<{ config?: LovelaceCardConfig }>;
    const coreConfig = customEv.detail?.config;
    if (!coreConfig) return;

    const merged = this._mergeCoreConfig(coreConfig);
    this._config = merged;
    fireEvent(this, "config-changed", { config: merged });
  };

  private _handleCoreEditSubElement = (ev: Event): void => {
    const customEv = ev as CustomEvent<{
      config?: unknown;
      saveConfig?: (newConfig: unknown) => unknown;
      context?: unknown;
      type?: string;
    }>;
    const detail = customEv.detail;
    if (!detail || typeof detail.saveConfig !== "function") {
      return;
    }

    ev.stopPropagation();

    const originalSaveConfig = detail.saveConfig;
    const wrappedSaveConfig = (newSubConfig: unknown): unknown => {
      const result = originalSaveConfig(newSubConfig);
      if (result && typeof result === "object" && "type" in result) {
        const merged = this._mergeCoreConfig(result as LovelaceCardConfig);
        this._config = merged;
        return merged;
      }
      return result;
    };

    fireEvent(this, "edit-sub-element", {
      ...detail,
      saveConfig: wrappedSaveConfig,
    });
  };

  private _computeLabelCallback = (schema: { name: string }): string => {
    const { name } = schema;
    switch (name) {
      case "show_temperature_in_icon":
        return localizeField(this.hass, "show_temperature_in_icon");
      case "temperature_sensor":
        return withOptional(
          this.hass,
          localizeField(this.hass, "temperature_sensor")
        );
      case "temp_resolution":
        return withOptional(
          this.hass,
          localizeField(this.hass, "temp_resolution")
        );
      default:
        return name;
    }
  };

  render() {
    if (!this.hass || !this._config) {
      return nothing;
    }

    return html`
      <div class="card-config">
        <ha-form
          .hass=${this.hass}
          .data=${this._config}
          .schema=${this._getExtensionSchema()}
          .computeLabel=${this._computeLabelCallback}
          @value-changed=${this._handleExtensionValueChanged}
        ></ha-form>

        ${this._coreEditor ? html`${this._coreEditor}` : nothing}
      </div>
    `;
  }
}
