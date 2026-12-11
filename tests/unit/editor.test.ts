import { beforeEach, describe, expect, it, vi } from "vitest";
import "../../src/main";
import type { ClimateTileExtCardEditor } from "../../src/editor";
import {
  createMockHass,
  registerMockCoreTileElements,
} from "../mocks/climate-mock";

async function flushMicrotasks(): Promise<void> {
  await new Promise((r) => setTimeout(r, 0));
}

describe("climate-tile-ext-card-editor", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    registerMockCoreTileElements();
  });

  it("mounts core hui-tile-card-editor and merges config-changed events", async () => {
    const editor = document.createElement(
      "climate-tile-ext-card-editor"
    ) as ClimateTileExtCardEditor;
    const hass = createMockHass();
    editor.hass = hass;
    editor.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      show_temperature_in_icon: true,
      temperature_sensor: "sensor.living_room_temperature",
      temp_resolution: 0,
    });
    document.body.appendChild(editor);

    await flushMicrotasks();
    await editor.updateComplete;
    await flushMicrotasks();

    const coreEditor = editor.shadowRoot?.querySelector(
      "hui-tile-card-editor"
    ) as (HTMLElement & { config?: Record<string, unknown> }) | null;
    expect(coreEditor).not.toBeNull();
    expect(coreEditor?.config?.type).toBe("tile");
    expect(coreEditor?.config?.show_temperature_in_icon).toBeUndefined();

    const onConfigChanged = vi.fn();
    editor.addEventListener("config-changed", onConfigChanged);

    coreEditor?.dispatchEvent(
      new CustomEvent("config-changed", {
        bubbles: true,
        composed: true,
        detail: {
          config: {
            type: "tile",
            entity: "climate.living_room",
            name: "Bedroom AC",
          },
        },
      })
    );

    expect(onConfigChanged).toHaveBeenCalledTimes(1);
    const merged = onConfigChanged.mock.calls[0][0].detail.config;
    expect(merged).toEqual({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      name: "Bedroom AC",
      show_temperature_in_icon: true,
      temperature_sensor: "sensor.living_room_temperature",
      temp_resolution: 0,
    });
  });

  it("intercepts core config-changed while disconnected during sub-element editing and wraps edit-sub-element saveConfig", async () => {
    const editor = document.createElement(
      "climate-tile-ext-card-editor"
    ) as ClimateTileExtCardEditor;
    editor.hass = createMockHass();
    editor.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      show_temperature_in_icon: true,
      temperature_sensor: "sensor.living_room_temperature",
      temp_resolution: 1,
    });
    document.body.appendChild(editor);

    await flushMicrotasks();
    await editor.updateComplete;
    await flushMicrotasks();

    const coreEditor = editor.shadowRoot?.querySelector(
      "hui-tile-card-editor"
    ) as (HTMLElement & { config?: Record<string, unknown> }) | null;
    expect(coreEditor).not.toBeNull();

    // Home Assistant attaches config-changed directly on the card editor element
    const onConfigChanged = vi.fn();
    editor.addEventListener("config-changed", onConfigChanged);

    // Intercept edit-sub-element as HA's dialog does
    let receivedSaveConfig: ((cfg: unknown) => unknown) | undefined;
    editor.addEventListener("edit-sub-element", (ev) => {
      receivedSaveConfig = (ev as CustomEvent).detail?.saveConfig;
    });

    coreEditor?.dispatchEvent(
      new CustomEvent("edit-sub-element", {
        bubbles: true,
        composed: true,
        detail: {
          type: "feature",
          config: { type: "climate-hvac-modes" },
          saveConfig: (newFeature: unknown) => {
            // Core editor fires config-changed with type: "tile" while disconnected
            coreEditor.dispatchEvent(
              new CustomEvent("config-changed", {
                bubbles: true,
                composed: true,
                detail: {
                  config: {
                    type: "tile",
                    entity: "climate.living_room",
                    features: [newFeature],
                  },
                },
              })
            );
          },
        },
      })
    );

    expect(typeof receivedSaveConfig).toBe("function");

    // HA disconnects the card editor while the feature sub-editor is open
    editor.remove();

    // Feature sub-editor invokes saveConfig while card editor is disconnected
    receivedSaveConfig?.({
      type: "climate-hvac-modes",
      style: "icons",
      hvac_modes: ["heat", "cool", "off"],
    });

    expect(onConfigChanged).toHaveBeenCalledTimes(1);
    const merged = onConfigChanged.mock.calls[0][0].detail.config;
    expect(merged).toEqual({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      features: [
        {
          type: "climate-hvac-modes",
          style: "icons",
          hvac_modes: ["heat", "cool", "off"],
        },
      ],
      show_temperature_in_icon: true,
      temperature_sensor: "sensor.living_room_temperature",
      temp_resolution: 1,
    });
  });

  it("clears temperature_sensor and validates temp_resolution on ha-form value-changed", async () => {
    const editor = document.createElement(
      "climate-tile-ext-card-editor"
    ) as ClimateTileExtCardEditor;
    editor.hass = createMockHass();
    editor.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      show_temperature_in_icon: true,
      temperature_sensor: "sensor.living_room_temperature",
      temp_resolution: 1,
    });
    document.body.appendChild(editor);

    await flushMicrotasks();
    await editor.updateComplete;

    const haForm = editor.shadowRoot?.querySelector("ha-form");
    expect(haForm).not.toBeNull();

    const onConfigChanged = vi.fn();
    editor.addEventListener("config-changed", onConfigChanged);

    // 1. Omitting temperature_sensor (clearing optional entity selector) removes it
    haForm?.dispatchEvent(
      new CustomEvent("value-changed", {
        bubbles: true,
        composed: true,
        detail: {
          value: {
            show_temperature_in_icon: true,
            temp_resolution: 1,
          },
        },
      })
    );
    expect(onConfigChanged).toHaveBeenCalledTimes(1);
    expect(
      "temperature_sensor" in onConfigChanged.mock.calls[0][0].detail.config
    ).toBe(false);

    // 2. Setting undefined or blank string also clears it, and invalid temp_resolution (2 or 9) falls back
    haForm?.dispatchEvent(
      new CustomEvent("value-changed", {
        bubbles: true,
        composed: true,
        detail: {
          value: {
            show_temperature_in_icon: true,
            temperature_sensor: undefined,
            temp_resolution: 2,
          },
        },
      })
    );
    expect(onConfigChanged).toHaveBeenCalledTimes(2);
    const secondConfig = onConfigChanged.mock.calls[1][0].detail.config;
    expect("temperature_sensor" in secondConfig).toBe(false);
    expect(secondConfig.temp_resolution).toBe(1);

    // 3. Valid trimmed sensor string is preserved
    haForm?.dispatchEvent(
      new CustomEvent("value-changed", {
        bubbles: true,
        composed: true,
        detail: {
          value: {
            show_temperature_in_icon: true,
            temperature_sensor: " sensor.living_room_temperature ",
            temp_resolution: 0,
          },
        },
      })
    );
    expect(onConfigChanged).toHaveBeenCalledTimes(3);
    expect(onConfigChanged.mock.calls[2][0].detail.config).toMatchObject({
      temperature_sensor: "sensor.living_room_temperature",
      temp_resolution: 0,
    });
  });

  it("handles null or undefined config gracefully in setConfig", () => {
    const editor = document.createElement(
      "climate-tile-ext-card-editor"
    ) as ClimateTileExtCardEditor;
    expect(() => editor.setConfig(null as never)).not.toThrow();
    expect(() => editor.setConfig(undefined as never)).not.toThrow();
  });
});
