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
  private _schemaCache?: {
    key: string;
    schema: Array<Record<string, unknown>>;
  };

  static styles = styles;

  connectedCallback(): void {
    super.connectedCallback();
    this._ensureCoreEditor();
  }

  setConfig(config: LovelaceCardConfig): void {
    let tempResolution = DEFAULT_TEMP_RESOLUTION;
    try {
      tempResolution = parseTempResolution(config.temp_resolution);
    } catch {
      tempResolution = DEFAULT_TEMP_RESOLUTION;
    }

    this._config = {
      ...config,
      entity: typeof config.entity === "string" ? config.entity : "",
      show_temperature_in_icon: config.show_temperature_in_icon !== false,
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
        editor.addEventListener("config-changed", this._handleCoreConfigChanged);
        this._coreEditor = editor;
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

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._coreEditor) {
      this._coreEditor.removeEventListener(
        "config-changed",
        this._handleCoreConfigChanged
      );
    }
  }

  private _getExtensionSchema(): Array<Record<string, unknown>> {
    const showTemp = this._config?.show_temperature_in_icon !== false;
    const cacheKey = `${this.hass?.locale?.language ?? ""}|${showTemp}`;
    if (this._schemaCache?.key === cacheKey) {
      return this._schemaCache.schema;
    }

    const schema: Array<Record<string, unknown>> = [
      {
        name: "show_temperature_in_icon",
        selector: { boolean: {} },
      },
    ];

    if (showTemp) {
      schema.push(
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
              max: 2,
              step: 1,
              mode: "slider",
            },
          },
        }
      );
    }

    this._schemaCache = { key: cacheKey, schema };
    return schema;
  }

  private _handleExtensionValueChanged = (ev: CustomEvent): void => {
    ev.stopPropagation();
    const raw = (ev.detail?.value ?? {}) as Record<string, unknown>;
    const nextConfig: ClimateTileExtCardConfig = {
      ...(this._config ?? { type: CARD_TYPE, entity: "" }),
      ...raw,
      type: CARD_TYPE,
    };

    if (
      typeof nextConfig.temperature_sensor === "string" &&
      nextConfig.temperature_sensor.trim() === ""
    ) {
      delete nextConfig.temperature_sensor;
    }

    this._config = nextConfig;
    fireEvent(this, "config-changed", { config: nextConfig });
  };

  private _handleCoreConfigChanged = (ev: Event): void => {
    ev.stopPropagation();
    const customEv = ev as CustomEvent<{ config?: LovelaceCardConfig }>;
    const coreConfig = customEv.detail?.config;
    if (!coreConfig) return;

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

    this._config = merged;
    fireEvent(this, "config-changed", { config: merged });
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
        <ha-expansion-panel
          outlined
          expanded
          data-section="temperature-display"
          .header=${localizeField(this.hass, "temperature_display")}
        >
          <ha-icon slot="leading-icon" icon="mdi:thermometer"></ha-icon>
          <div class="panel-content">
            <ha-form
              .hass=${this.hass}
              .data=${this._config}
              .schema=${this._getExtensionSchema()}
              .computeLabel=${this._computeLabelCallback}
              @value-changed=${this._handleExtensionValueChanged}
            ></ha-form>
          </div>
        </ha-expansion-panel>

        ${this._coreEditor ? html`${this._coreEditor}` : nothing}
      </div>
    `;
  }
}
