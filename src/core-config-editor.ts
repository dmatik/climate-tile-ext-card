import { html, LitElement, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import styles from "./editor.styles";
import type {
  CoreConfigEditor,
  CoreConfigEditorContent,
  CoreConfigEditorHost,
  HomeAssistant,
  LovelaceCardConfig,
} from "./types";

export const CORE_CONFIG_EDITOR_TAG = "climate-tile-ext-core-config-editor";
export const CORE_HOST_TAG = "hui-config-editor";

/** Tab name the core host uses for the `getActions()` form. */
const ACTIONS_TAB = "extras";
const TAB_ICONS: Record<string, string> = {
  appearance: "mdi:palette",
  [ACTIONS_TAB]: "mdi:gesture-tap",
};

/**
 * Renders the core Tile editor of Home Assistant 2027.1+.
 *
 * There `getConfigElement()` returns an empty `<hui-config-editor>` and the
 * form is described by `getConfigEditor()`. Core's own dialog connects the two
 * and shows one tab at a time, but only for cards that are not wrapped. This
 * element does the same for the wrapped Tile card, showing the first tab
 * directly and the others as collapsible panels.
 *
 * `config-changed` and `edit-sub-element` events bubble up from the hosts.
 */
export class ClimateTileExtCoreConfigEditor extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @property({ attribute: false }) public lovelace?: unknown;
  @property({ attribute: false }) public editor?: CoreConfigEditor;

  @state() private _config?: LovelaceCardConfig;
  @state() private _content?: CoreConfigEditorContent;

  private _contentConfig?: LovelaceCardConfig;

  static styles = styles;

  setConfig(config: LovelaceCardConfig): void {
    this._config = config;
  }

  protected willUpdate(): void {
    if (
      this.editor &&
      this.hass &&
      this._config &&
      this._config !== this._contentConfig
    ) {
      this._contentConfig = this._config;
      this._updateContent(this.editor, this.hass, this._config).catch((err) =>
        console.error("climate-tile-ext-card: core Tile editor failed", err)
      );
    }
  }

  private async _updateContent(
    editor: CoreConfigEditor,
    hass: HomeAssistant,
    config: LovelaceCardConfig
  ): Promise<void> {
    const normalized = editor.normalizeConfig?.(config, hass) ?? config;
    const data = editor.configToData?.(normalized) ?? normalized;

    // Keep the schema objects while they are still valid, as core does, so the
    // forms do not lose their UI state on every change.
    const previous = this._content;
    if (
      previous &&
      !editor.schemaDependencies?.some(
        (key) =>
          JSON.stringify(previous.data[key]) !== JSON.stringify(data[key])
      )
    ) {
      this._content = { ...previous, data };
      return;
    }

    const schema = await editor.getSchema(data, hass);
    if (config !== this._config) {
      return;
    }
    const actions = editor.getActions?.(data, hass);
    this._content = {
      data,
      tabs:
        "tabs" in schema
          ? schema.tabs
          : [{ name: "config", schema: schema.schema }],
      actions: actions && Object.keys(actions).length ? actions : undefined,
    };
  }

  protected updated(): void {
    const config = this._config;
    if (!config) return;
    this.renderRoot
      .querySelectorAll<CoreConfigEditorHost>(CORE_HOST_TAG)
      .forEach((host) => host.setConfig(config));
  }

  private _tabTitle(tab: string): string {
    const key =
      tab === ACTIONS_TAB
        ? "ui.panel.lovelace.editor.card.generic.interactions"
        : `ui.panel.lovelace.editor.edit_card.tab_${tab}`;
    return this.hass?.localize(key) || tab;
  }

  private _renderHost(tab: string): TemplateResult {
    return html`
      <hui-config-editor
        .hass=${this.hass}
        .editor=${this.editor}
        .content=${this._content}
        .tab=${tab}
      ></hui-config-editor>
    `;
  }

  render() {
    if (!this._content) {
      return nothing;
    }

    const [first, ...rest] = this._content.tabs.map((tab) => tab.name);
    if (this._content.actions) {
      rest.push(ACTIONS_TAB);
    }

    return html`
      <div class="card-config">
        ${first ? this._renderHost(first) : nothing}
        ${rest.map(
          (tab) => html`
            <ha-expansion-panel outlined .header=${this._tabTitle(tab)}>
              <ha-icon
                slot="leading-icon"
                .icon=${TAB_ICONS[tab] ?? "mdi:cog"}
              ></ha-icon>
              <div class="panel-content">${this._renderHost(tab)}</div>
            </ha-expansion-panel>
          `
        )}
      </div>
    `;
  }
}
