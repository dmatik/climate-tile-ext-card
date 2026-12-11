import { expect, test } from "@playwright/test";

test.describe("climate-tile-ext-card E2E", () => {
  test("shows temperature by default with hidden badge, and restores icon/badge when disabled", async ({
    page,
  }) => {
    await page.goto("/tests/e2e/harness/index.html");

    await page.evaluate(() => {
      const mount = document.getElementById("mount");
      const card = document.createElement("climate-tile-ext-card");
      card.setConfig({
        type: "custom:climate-tile-ext-card",
        entity: "climate.living_room",
      });
      card.hass = window.__createHass();
      mount.appendChild(card);
    });

    const tempSpan = page.locator("climate-tile-ext-card .climate-tile-ext-temp");
    const badge = page.locator('climate-tile-ext-card ha-tile-badge[slot="badge"]');
    await expect(tempSpan).toHaveText("22.4°");
    await expect(tempSpan).toHaveClass(/resolution-1/);
    await expect(badge).toBeHidden();

    // Verify HVAC heat color is inherited by .climate-tile-ext-temp
    await expect(tempSpan).toHaveCSS("color", "rgb(255, 111, 0)");

    // Switch HVAC state to cool -> color changes to cool blue
    await page.evaluate(() => {
      const card = document.querySelector("climate-tile-ext-card");
      const hass = window.__createHass();
      hass.states["climate.living_room"].state = "cool";
      card.hass = hass;
    });

    await expect(tempSpan).toHaveCSS("color", "rgb(33, 150, 243)");

    // Switch HVAC state to off -> uses --primary-text-color (rgb(33, 33, 33))
    await page.evaluate(() => {
      const card = document.querySelector("climate-tile-ext-card");
      const hass = window.__createHass();
      hass.states["climate.living_room"].state = "off";
      card.hass = hass;
    });

    await expect(tempSpan).toHaveClass(/inactive/);
    await expect(tempSpan).toHaveCSS("color", "rgb(33, 33, 33)");

    // Disable show_temperature_in_icon -> restores standard icon and badge
    await page.evaluate(() => {
      const card = document.querySelector("climate-tile-ext-card");
      card.setConfig({
        type: "custom:climate-tile-ext-card",
        entity: "climate.living_room",
        show_temperature_in_icon: false,
      });
    });

    await expect(tempSpan).toHaveCount(0);
    await expect(badge).toBeVisible();
  });

  test("uses external temperature_sensor and falls back to icon when unavailable", async ({
    page,
  }) => {
    await page.goto("/tests/e2e/harness/index.html");

    await page.evaluate(() => {
      const mount = document.getElementById("mount");
      const card = document.createElement("climate-tile-ext-card");
      card.setConfig({
        type: "custom:climate-tile-ext-card",
        entity: "climate.living_room",
        show_temperature_in_icon: true,
        temperature_sensor: "sensor.living_room_temperature",
        temp_resolution: 1,
      });
      card.hass = window.__createHass();
      mount.appendChild(card);
    });

    const tempSpan = page.locator("climate-tile-ext-card .climate-tile-ext-temp");
    const badge = page.locator('climate-tile-ext-card ha-tile-badge[slot="badge"]');
    await expect(tempSpan).toHaveText("21.9°");
    await expect(tempSpan).toHaveClass(/resolution-1/);
    await expect(badge).toBeHidden();

    // External sensor becomes unavailable -> falls back to standard icon and badge
    await page.evaluate(() => {
      const card = document.querySelector("climate-tile-ext-card");
      const hass = window.__createHass();
      hass.states["sensor.living_room_temperature"].state = "unavailable";
      card.hass = hass;
    });

    await expect(tempSpan).toHaveCount(0);
    await expect(badge).toBeVisible();
  });

  test("editor mounts core hui-tile-card-editor and preserves custom config", async ({
    page,
  }) => {
    await page.goto("/tests/e2e/harness/index.html");

    const mergedConfig = await page.evaluate(async () => {
      const mount = document.getElementById("mount");
      const editor = document.createElement("climate-tile-ext-card-editor");
      editor.hass = window.__createHass();
      editor.setConfig({
        type: "custom:climate-tile-ext-card",
        entity: "climate.living_room",
        show_temperature_in_icon: true,
        temp_resolution: 0,
      });
      mount.appendChild(editor);

      await new Promise((r) => setTimeout(r, 50));

      return new Promise((resolve) => {
        editor.addEventListener("config-changed", (ev) => {
          resolve(ev.detail.config);
        });
        const coreEditor = editor.shadowRoot.querySelector(
          "hui-tile-card-editor"
        );
        coreEditor.dispatchEvent(
          new CustomEvent("config-changed", {
            bubbles: true,
            composed: true,
            detail: {
              config: {
                type: "tile",
                entity: "climate.living_room",
                name: "Updated AC",
              },
            },
          })
        );
      });
    });

    expect(mergedConfig).toEqual({
      type: "custom:climate-tile-ext-card",
      entity: "climate.living_room",
      name: "Updated AC",
      show_temperature_in_icon: true,
      temp_resolution: 0,
    });
  });

  test("stretches to full row height in Grid layout and keeps intrinsic height in Masonry layout", async ({
    page,
  }) => {
    await page.goto("/tests/e2e/harness/index.html");

    const heights = await page.evaluate(async () => {
      const mount = document.getElementById("mount");
      const hass = window.__createHass();
      const features = [{ type: "climate-hvac-modes" }];

      const createExtCard = () => {
        const el = document.createElement("climate-tile-ext-card");
        el.setConfig({
          type: "custom:climate-tile-ext-card",
          entity: "climate.living_room",
          features,
        });
        el.hass = hass;
        return el;
      };

      const createCoreCard = () => {
        const el = document.createElement("hui-tile-card");
        el.setConfig({
          type: "tile",
          entity: "climate.living_room",
          features,
        });
        el.hass = hass;
        return el;
      };

      // 1. Sections / Grid layout (2 rows = 2 * 56px + 8px = 120px)
      const gridSection = document.createElement("div");
      gridSection.style.cssText =
        "display: grid; grid-template-columns: repeat(12, 1fr); grid-auto-rows: 56px; gap: 8px;";

      const gridExtWrapper = document.createElement("div");
      gridExtWrapper.style.cssText = "grid-column: span 6; grid-row: span 2; height: 100%;";
      const gridExtCard = createExtCard();
      gridExtWrapper.appendChild(gridExtCard);

      const gridCoreWrapper = document.createElement("div");
      gridCoreWrapper.style.cssText = "grid-column: span 6; grid-row: span 2; height: 100%;";
      const gridCoreCard = createCoreCard();
      gridCoreWrapper.appendChild(gridCoreCard);

      gridSection.appendChild(gridExtWrapper);
      gridSection.appendChild(gridCoreWrapper);
      mount.appendChild(gridSection);

      // 2. Masonry layout (unconstrained height: auto)
      const masonrySection = document.createElement("div");
      masonrySection.style.cssText =
        "display: flex; gap: 8px; align-items: flex-start; margin-top: 16px;";

      const masonryExtWrapper = document.createElement("div");
      masonryExtWrapper.style.cssText = "flex: 1;";
      const masonryExtCard = createExtCard();
      masonryExtWrapper.appendChild(masonryExtCard);

      const masonryCoreWrapper = document.createElement("div");
      masonryCoreWrapper.style.cssText = "flex: 1;";
      const masonryCoreCard = createCoreCard();
      masonryCoreWrapper.appendChild(masonryCoreCard);

      masonrySection.appendChild(masonryExtWrapper);
      masonrySection.appendChild(masonryCoreWrapper);
      mount.appendChild(masonrySection);

      await new Promise((r) => setTimeout(r, 80));

      const getHaCardHeight = (el) => {
        const inner = el.shadowRoot?.querySelector("hui-tile-card") ?? el;
        return inner.shadowRoot.querySelector("ha-card").getBoundingClientRect().height;
      };

      return {
        gridExtHost: gridExtCard.getBoundingClientRect().height,
        gridCoreHost: gridCoreCard.getBoundingClientRect().height,
        gridExtHaCard: getHaCardHeight(gridExtCard),
        gridCoreHaCard: getHaCardHeight(gridCoreCard),
        masonryExtHost: masonryExtCard.getBoundingClientRect().height,
        masonryCoreHost: masonryCoreCard.getBoundingClientRect().height,
        masonryExtHaCard: getHaCardHeight(masonryExtCard),
        masonryCoreHaCard: getHaCardHeight(masonryCoreCard),
      };
    });

    // Grid layout: both stretch to full 2-row height (120px)
    expect(heights.gridExtHost).toBe(120);
    expect(heights.gridCoreHost).toBe(120);
    expect(heights.gridExtHaCard).toBe(120);
    expect(heights.gridCoreHaCard).toBe(120);

    // Masonry layout: both have the same smaller intrinsic height (< 120px)
    expect(heights.masonryExtHost).toBe(heights.masonryCoreHost);
    expect(heights.masonryExtHaCard).toBe(heights.masonryCoreHaCard);
    expect(heights.masonryExtHaCard).toBeLessThan(120);
  });

  test("preserves LTR direction for negative temperatures in RTL mode, dark mode inactive color, and icon clickability", async ({
    page,
  }) => {
    await page.goto("/tests/e2e/harness/index.html");

    await page.evaluate(() => {
      document.documentElement.setAttribute("dir", "rtl");
      document.documentElement.style.setProperty(
        "--primary-text-color",
        "rgb(225, 225, 225)"
      );
      window.__iconClicks = 0;

      const mount = document.getElementById("mount");
      const card = document.createElement("climate-tile-ext-card");
      card.setConfig({
        type: "custom:climate-tile-ext-card",
        entity: "climate.living_room",
      });
      const hass = window.__createHass();
      hass.locale = { language: "he" };
      hass.states["climate.living_room"].state = "off";
      hass.states["climate.living_room"].attributes.current_temperature = -12.4;
      card.hass = hass;
      mount.appendChild(card);

      setTimeout(() => {
        const tileIcon = card.shadowRoot
          ?.querySelector("hui-tile-card")
          ?.shadowRoot?.querySelector("ha-tile-icon");
        tileIcon?.addEventListener("click", () => {
          window.__iconClicks += 1;
        });
      }, 50);
    });

    const tempSpan = page.locator("climate-tile-ext-card .climate-tile-ext-temp");
    await expect(tempSpan).toHaveText("-12.4°");
    await expect(tempSpan).toHaveClass(/compact/);
    await expect(tempSpan).toHaveClass(/inactive/);

    const styles = await tempSpan.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        direction: cs.direction,
        color: cs.color,
        userSelect: cs.userSelect,
        pointerEvents: cs.pointerEvents,
      };
    });
    expect(styles.direction).toBe("ltr");
    expect(styles.color).toBe("rgb(225, 225, 225)");
    expect(styles.userSelect).toBe("none");
    expect(styles.pointerEvents).toBe("none");

    await page.waitForTimeout(80);
    await page.locator("climate-tile-ext-card ha-tile-icon").click();
    const clicks = await page.evaluate(() => window.__iconClicks);
    expect(clicks).toBe(1);
  });
});
