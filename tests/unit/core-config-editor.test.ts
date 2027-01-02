import { beforeEach, describe, expect, it, vi } from "vitest";
import "../../src/main";
import type { ClimateTileExtCardEditor } from "../../src/editor";
import type { HomeAssistant, LovelaceCardConfig } from "../../src/types";
import {
  createMockHass,
  registerMockCoreTileElements,
} from "../mocks/climate-mock";

interface MockHost extends HTMLElement {
  hass?: HomeAssistant;
  editor?: unknown;
  content?: {
    data: LovelaceCardConfig;
    tabs: Array<{ name: string }>;
    actions?: unknown;
  };
  tab?: string;
  config?: LovelaceCardConfig;
}

// Home Assistant 2027.1: getConfigElement() returns an empty host element, and
// the Tile form itself comes from getConfigEditor().
class MockHuiConfigEditor extends HTMLElement {
  config?: LovelaceCardConfig;
  setConfig(config: LovelaceCardConfig) {
    this.config = config;
  }
}

const getSchema = vi.fn((_data: LovelaceCardConfig) => ({
  tabs: [
    { name: "essentials", schema: [{ name: "entity" }] },
    { name: "appearance", schema: [{ name: "icon" }] },
  ],
}));

const tileEditor = {
  schemaDependencies: ["entity"],
  normalizeConfig: ({ name, ...rest }: LovelaceCardConfig) =>
    name === undefined ? rest : { ...rest, primary: name },
  configToData: ({ vertical, ...rest }: LovelaceCardConfig) => ({
    ...rest,
    content_layout: vertical ? "vertical" : "horizontal",
  }),
  getSchema,
  getActions: () => ({ tap_action: { default: "more-info" } }),
};

const settle = async (editor: ClimateTileExtCardEditor) => {
  for (let i = 0; i < 4; i++) {
    await new Promise((r) => setTimeout(r, 0));
    await editor.updateComplete;
  }
};

const mount = async (config: Record<string, unknown> = {}) => {
  const editor = document.createElement(
    "climate-tile-ext-card-editor"
  ) as ClimateTileExtCardEditor;
  editor.hass = createMockHass();
  editor.setConfig({
    type: "custom:climate-tile-ext-card",
    entity: "climate.living_room",
    temp_resolution: 0,
    ...config,
  });
  document.body.appendChild(editor);
  await settle(editor);
  return editor;
};

const hosts = (editor: ClimateTileExtCardEditor): MockHost[] => {
  const core = editor.shadowRoot?.querySelector(
    "climate-tile-ext-core-config-editor"
  );
  return Array.from(
    core?.shadowRoot?.querySelectorAll("hui-config-editor") ?? []
  ) as MockHost[];
};

describe("core Tile editor on Home Assistant 2027.1+", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    getSchema.mockClear();
    registerMockCoreTileElements();
    if (!customElements.get("hui-config-editor")) {
      customElements.define("hui-config-editor", MockHuiConfigEditor);
    }
    Object.assign(customElements.get("hui-tile-card")!, {
      getConfigElement: async () => document.createElement("hui-config-editor"),
      getConfigEditor: async () => tileEditor,
    });
  });

  it("renders every tab of the core Tile form, including the actions", async () => {
    const editor = await mount({ name: "Bedroom", vertical: true });

    expect(hosts(editor).map((host) => host.tab)).toEqual([
      "essentials",
      "appearance",
      "extras",
    ]);
    for (const host of hosts(editor)) {
      expect(host.editor).toBe(tileEditor);
      expect(host.hass).toBe(editor.hass);
      expect(host.config).toBeDefined();
      expect(host.content?.actions).toBeDefined();
      expect(host.content?.data).toEqual({
        type: "tile",
        entity: "climate.living_room",
        primary: "Bedroom",
        content_layout: "vertical",
      });
    }
  });

  it("merges changes from any tab into the extension config", async () => {
    const editor = await mount();
    const onConfigChanged = vi.fn();
    editor.addEventListener("config-changed", onConfigChanged);

    hosts(editor)[1].dispatchEvent(
      new CustomEvent("config-changed", {
        bubbles: true,
        composed: true,
        detail: {
          config: {
            type: "tile",
            entity: "climate.living_room",
            icon: "mdi:fan",
          },
        },
      })
    );

    expect(onConfigChanged).toHaveBeenCalledTimes(1);
    expect(onConfigChanged.mock.calls[0][0].detail.config).toEqual({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      icon: "mdi:fan",
      show_temperature_in_icon: true,
      temp_resolution: 0,
    });
  });

  it("updates the data and only rebuilds the schema when a dependency changes", async () => {
    const editor = await mount();
    expect(getSchema).toHaveBeenCalledTimes(1);

    const base = { type: "custom:climate-tile-ext-card" };
    editor.setConfig({ ...base, entity: "climate.living_room", color: "red" });
    await settle(editor);
    expect(hosts(editor)[0].content?.data.color).toBe("red");
    expect(getSchema).toHaveBeenCalledTimes(1);

    editor.setConfig({ ...base, entity: "climate.bedroom" });
    await settle(editor);
    expect(hosts(editor)[0].content?.data.entity).toBe("climate.bedroom");
    expect(getSchema).toHaveBeenCalledTimes(2);
  });
});
