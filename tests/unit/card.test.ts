import { beforeEach, describe, expect, it, vi } from "vitest";
import "../../src/main";
import { ClimateTileExtCard } from "../../src/card";
import { INJECTED_ICON_STYLES } from "../../src/card.styles";
import * as haTileLoader from "../../src/ha-tile-loader";
import {
  createMockHass,
  HVAC_STATE_COLORS,
  registerMockCoreTileElements,
} from "../mocks/climate-mock";

async function flushMicrotasks(): Promise<void> {
  await new Promise((r) => setTimeout(r, 0));
}

describe("climate-tile-ext-card", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    registerMockCoreTileElements();
  });

  it("registers custom element and window.customCards entry", () => {
    expect(customElements.get("climate-tile-ext-card")).toBeDefined();
    expect(
      window.customCards.some((c) => c.type === "climate-tile-ext-card")
    ).toBe(true);
  });

  it("validates entity and temp_resolution in setConfig", () => {
    const card = new ClimateTileExtCard();
    expect(() => card.setConfig({ type: "custom:climate-tile-ext-card" })).toThrow(
      "You need to define an entity"
    );
    expect(() =>
      card.setConfig({
        type: "custom:climate-tile-ext-card",
        entity: "climate.living_room",
        temp_resolution: 2,
      })
    ).toThrow();
    expect(() =>
      card.setConfig({
        type: "custom:climate-tile-ext-card",
        entity: "climate.living_room",
        temp_resolution: 5,
      })
    ).toThrow();
  });

  it("provides getStubConfig preferring climate entities", () => {
    const hass = createMockHass();
    const stub = ClimateTileExtCard.getStubConfig(hass);
    expect(stub).toEqual({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      show_temperature_in_icon: true,
      temp_resolution: 1,
    });
  });

  it("delegates to hui-tile-card and keeps icon untouched when show_temperature_in_icon is false", async () => {
    const card = document.createElement(
      "climate-tile-ext-card"
    ) as ClimateTileExtCard;
    const hass = createMockHass();
    card.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      features: [{ type: "climate-hvac-modes" }],
    });
    card.hass = hass;
    document.body.appendChild(card);

    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    const innerTile = card.shadowRoot?.querySelector("hui-tile-card");
    expect(innerTile).not.toBeNull();
    expect(card.getCardSize()).toBe(2);
    expect(card.getGridOptions()).toEqual({
      columns: 6,
      rows: 2,
      min_columns: 6,
      min_rows: 2,
    });

    const tileIcon = innerTile?.shadowRoot?.querySelector("ha-tile-icon");
    expect(tileIcon?.hasAttribute("data-climate-tile-ext-temp")).toBe(true);
    expect(
      tileIcon?.querySelector(".climate-tile-ext-temp")?.textContent
    ).toBe("22.4°");

    // Disable show_temperature_in_icon -> restores standard icon
    card.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      show_temperature_in_icon: false,
      features: [{ type: "climate-hvac-modes" }],
    });
    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    expect(tileIcon?.hasAttribute("data-climate-tile-ext-temp")).toBe(false);
    expect(
      tileIcon?.querySelector(".climate-tile-ext-temp")
    ).toBeNull();
  });

  it("renders temperature in ha-tile-icon with HVAC state color and supports external sensor + fallback", async () => {
    const card = document.createElement(
      "climate-tile-ext-card"
    ) as ClimateTileExtCard;
    const hass = createMockHass();
    card.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      show_temperature_in_icon: true,
      temp_resolution: 1,
    });
    card.hass = hass;
    document.body.appendChild(card);

    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    const innerTile = card.shadowRoot?.querySelector("hui-tile-card");
    const tileIcon = innerTile?.shadowRoot?.querySelector(
      "ha-tile-icon"
    ) as HTMLElement | null;
    expect(tileIcon?.hasAttribute("data-climate-tile-ext-temp")).toBe(true);
    expect(tileIcon?.style.getPropertyValue("--tile-icon-color")).toBe(
      HVAC_STATE_COLORS.heat
    );
    const span = tileIcon?.querySelector(".climate-tile-ext-temp");
    expect(span?.textContent).toBe("22.4°");
    expect(span?.classList.contains("resolution-1")).toBe(true);
    expect(span?.classList.contains("inactive")).toBe(false);

    // Switch climate entity to off -> adds .inactive class
    const offHass = createMockHass();
    offHass.states["climate.living_room"].state = "off";
    card.hass = offHass;
    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    expect(
      tileIcon
        ?.querySelector(".climate-tile-ext-temp")
        ?.classList.contains("inactive")
    ).toBe(true);

    // Switch back to cool -> removes .inactive class
    const coolHass = createMockHass();
    coolHass.states["climate.living_room"].state = "cool";
    card.hass = coolHass;
    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    expect(
      tileIcon
        ?.querySelector(".climate-tile-ext-temp")
        ?.classList.contains("inactive")
    ).toBe(false);

    // Switch to external sensor with resolution 0
    card.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      show_temperature_in_icon: true,
      temperature_sensor: "sensor.living_room_temperature",
      temp_resolution: 0,
    });
    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    expect(tileIcon?.querySelector(".climate-tile-ext-temp")?.textContent).toBe(
      "22°"
    );
    expect(
      tileIcon
        ?.querySelector(".climate-tile-ext-temp")
        ?.classList.contains("resolution-0")
    ).toBe(true);

    // External sensor becomes unavailable -> falls back to standard icon
    const updatedHass = createMockHass();
    updatedHass.states["sensor.living_room_temperature"].state = "unavailable";
    card.hass = updatedHass;
    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    expect(tileIcon?.hasAttribute("data-climate-tile-ext-temp")).toBe(false);
    expect(tileIcon?.querySelector(".climate-tile-ext-temp")).toBeNull();
  });

  it("sets height: 100% on :host and hui-tile-card so Grid cells stretch while Masonry stays intrinsic", () => {
    const cssText = ClimateTileExtCard.styles.cssText;
    expect(cssText).toMatch(/:host\s*\{[^}]*height:\s*100%/s);
    expect(cssText).toMatch(/hui-tile-card\s*\{[^}]*height:\s*100%/s);
  });

  it("computes accurate fallback grid options and card size before _tileCard is created", () => {
    const card = new ClimateTileExtCard();
    card.config = {
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      features: [
        { type: "target-temperature" },
        { type: "climate-hvac-modes" },
      ],
    };
    expect(card.getCardSize()).toBe(3);
    expect(card.getGridOptions()).toEqual({
      columns: 6,
      rows: 3,
      min_columns: 6,
      min_rows: 3,
    });

    card.config = {
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      vertical: true,
      features: [{ type: "climate-hvac-modes" }],
    };
    expect(card.getCardSize()).toBe(3);
    expect(card.getGridOptions()).toEqual({
      columns: 3,
      rows: 3,
      min_columns: 3,
      min_rows: 3,
    });

    card.config = {
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      features_position: "inline",
      features: [{ type: "climate-hvac-modes" }],
    };
    expect(card.getCardSize()).toBe(1);
    expect(card.getGridOptions()).toEqual({
      columns: 6,
      rows: 1,
      min_columns: 6,
      min_rows: 1,
    });
  });

  it("attaches MutationObserver even when inner tile card creates shadowRoot on connectedCallback", async () => {
    const card = document.createElement(
      "climate-tile-ext-card"
    ) as ClimateTileExtCard;
    const hass = createMockHass();
    card.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      show_temperature_in_icon: true,
      temp_resolution: 1,
    });
    card.hass = hass;

    // Simulate a real LitElement hui-tile-card whose shadowRoot is null until connected
    const innerTile = (card as unknown as { _tileCard: HTMLElement })._tileCard;
    const realShadow = innerTile.shadowRoot;
    let connected = false;
    Object.defineProperty(innerTile, "shadowRoot", {
      configurable: true,
      get: () => (connected ? realShadow : null),
    });

    document.body.appendChild(card);
    connected = true;
    await card.updateComplete;
    await flushMicrotasks();

    const tileIcon = realShadow?.querySelector("ha-tile-icon");
    expect(tileIcon?.querySelector(".climate-tile-ext-temp")?.textContent).toBe(
      "22.4°"
    );

    // Simulate hui-tile-card re-rendering and replacing ha-tile-icon asynchronously
    const newTileIcon = document.createElement("ha-tile-icon");
    newTileIcon.setAttribute("slot", "icon");
    const stateIcon = document.createElement("ha-state-icon");
    stateIcon.setAttribute("slot", "icon");
    newTileIcon.appendChild(stateIcon);
    tileIcon?.replaceWith(newTileIcon);

    await flushMicrotasks();
    expect(newTileIcon.querySelector(".climate-tile-ext-temp")?.textContent).toBe(
      "22.4°"
    );
  });

  it("applies user-select: none, pointer-events: none, and compact class only for negative/3-digit resolution-0 and resolution-1", async () => {
    expect(INJECTED_ICON_STYLES).toContain("user-select: none;");
    expect(INJECTED_ICON_STYLES).toContain("-webkit-user-select: none;");
    expect(INJECTED_ICON_STYLES).toContain("pointer-events: none;");
    expect(INJECTED_ICON_STYLES).toContain(".climate-tile-ext-temp.resolution-0.compact");
    expect(INJECTED_ICON_STYLES).toContain(".climate-tile-ext-temp.resolution-1.compact");
    expect(INJECTED_ICON_STYLES).not.toContain("resolution-2");

    const card = document.createElement(
      "climate-tile-ext-card"
    ) as ClimateTileExtCard;
    const hass = createMockHass();
    card.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      temp_resolution: 0,
    });
    card.hass = hass;
    document.body.appendChild(card);
    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    const getSpan = () =>
      card.shadowRoot
        ?.querySelector("hui-tile-card")
        ?.shadowRoot?.querySelector(".climate-tile-ext-temp");

    // resolution-0 positive 2-digit (22°) -> NOT compact (keeps 18px)
    expect(getSpan()?.textContent).toBe("22°");
    expect(getSpan()?.classList.contains("compact")).toBe(false);

    // resolution-0 negative 2-digit (-12°) -> compact
    const negHass = createMockHass();
    negHass.states["climate.living_room"].attributes.current_temperature = -12;
    card.hass = negHass;
    await flushMicrotasks();
    expect(getSpan()?.textContent).toBe("-12°");
    expect(getSpan()?.classList.contains("compact")).toBe(true);

    // resolution-1 positive 2-digit (22.4°) -> NOT compact (keeps 15px)
    card.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      temp_resolution: 1,
    });
    card.hass = createMockHass();
    await flushMicrotasks();
    expect(getSpan()?.textContent).toBe("22.4°");
    expect(getSpan()?.classList.contains("compact")).toBe(false);

    // resolution-1 3-digit (102.4°) -> compact
    const highHass = createMockHass();
    highHass.states["climate.living_room"].attributes.current_temperature = 102.4;
    card.hass = highHass;
    await flushMicrotasks();
    expect(getSpan()?.textContent).toBe("102.4°");
    expect(getSpan()?.classList.contains("compact")).toBe(true);
  });

  it("retries _ensureTileCard on subsequent hass update after a transient failure", async () => {
    const spy = vi
      .spyOn(haTileLoader, "isCoreTileCardLoaded")
      .mockReturnValue(false);
    const createSpy = vi
      .spyOn(haTileLoader, "createCoreTileCard")
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);

    const card = document.createElement(
      "climate-tile-ext-card"
    ) as ClimateTileExtCard;
    card.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
    });
    card.hass = createMockHass();
    document.body.appendChild(card);

    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    // First attempt failed -> still null
    expect(card.shadowRoot?.querySelector("hui-tile-card")).toBeNull();

    // Next hass update triggers retry and succeeds
    createSpy.mockRestore();
    spy.mockRestore();
    card.hass = createMockHass();
    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    expect(card.shadowRoot?.querySelector("hui-tile-card")).not.toBeNull();
  });

  it("sets aria-hidden='true' on temperature span, forwards layout/preview, and skips sync on unrelated hass updates", async () => {
    const card = document.createElement(
      "climate-tile-ext-card"
    ) as ClimateTileExtCard;
    const hass = createMockHass();
    card.setConfig({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
    });
    card.hass = hass;
    card.layout = "grid";
    card.preview = true;
    document.body.appendChild(card);

    await flushMicrotasks();
    await card.updateComplete;
    await flushMicrotasks();

    const innerTile = card.shadowRoot?.querySelector("hui-tile-card") as
      | (HTMLElement & { layout?: string; preview?: boolean })
      | null;
    expect(innerTile?.layout).toBe("grid");
    expect(innerTile?.preview).toBe(true);

    const span = innerTile?.shadowRoot?.querySelector(".climate-tile-ext-temp");
    expect(span?.getAttribute("aria-hidden")).toBe("true");

    // Spy on _syncTemperatureIcon to verify unrelated hass updates do not trigger DOM sync
    const syncSpy = vi.spyOn(
      card as unknown as { _syncTemperatureIcon: () => void },
      "_syncTemperatureIcon"
    );
    card.hass = {
      ...hass,
      states: {
        ...hass.states,
        "light.unrelated": {
          entity_id: "light.unrelated",
          state: "on",
          attributes: {},
          last_changed: "2026-01-01T00:00:00Z",
          last_updated: "2026-01-01T00:00:00Z",
          context: { id: "3", parent_id: null, user_id: null },
        },
      },
    };
    await card.updateComplete;
    await flushMicrotasks();

    expect(syncSpy).not.toHaveBeenCalled();
  });
});
