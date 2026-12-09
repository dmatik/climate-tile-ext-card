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
      temp_resolution: 2,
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
      temp_resolution: 2,
    });
  });
});
