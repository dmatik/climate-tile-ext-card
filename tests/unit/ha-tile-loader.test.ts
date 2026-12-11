import { describe, expect, it, vi } from "vitest";
import {
  createCoreTileCard,
  createCoreTileCardEditor,
  ensureCoreTileCardLoaded,
  isCoreTileCardLoaded,
} from "../../src/ha-tile-loader";
import { registerMockCoreTileElements } from "../mocks/climate-mock";

describe("ha-tile-loader", () => {
  it("waits for hui-tile-card upgrade when createCardElement returns an un-upgraded element", async () => {
    expect(isCoreTileCardLoaded()).toBe(false);

    (window as unknown as { loadCardHelpers?: unknown }).loadCardHelpers = vi
      .fn()
      .mockResolvedValue({
        createCardElement: () => {
          const unupgraded = document.createElement("hui-tile-card");
          setTimeout(() => {
            registerMockCoreTileElements();
          }, 10);
          return unupgraded;
        },
      });

    const card = await createCoreTileCard({
      type: "tile",
      entity: "climate.living_room",
    });

    expect(card).not.toBeNull();
    expect(card?.tagName.toLowerCase()).toBe("hui-tile-card");
    expect(typeof card?.setConfig).toBe("function");
  });

  it("loads core hui-tile-card and creates card and editor instances", async () => {
    registerMockCoreTileElements();
    expect(isCoreTileCardLoaded()).toBe(true);

    await ensureCoreTileCardLoaded();

    const card = await createCoreTileCard({
      type: "tile",
      entity: "climate.living_room",
    });
    expect(card).not.toBeNull();
    expect(card?.tagName.toLowerCase()).toBe("hui-tile-card");

    const editor = await createCoreTileCardEditor();
    expect(editor).not.toBeNull();
    expect(editor?.tagName.toLowerCase()).toBe("hui-tile-card-editor");
  });

  it("falls back cleanly when loadCardHelpers rejects", async () => {
    registerMockCoreTileElements();
    (window as unknown as { loadCardHelpers?: unknown }).loadCardHelpers = vi
      .fn()
      .mockRejectedValue(new Error("boom"));

    const card = await createCoreTileCard({
      type: "tile",
      entity: "climate.living_room",
    });
    expect(card?.tagName.toLowerCase()).toBe("hui-tile-card");
  });
});
