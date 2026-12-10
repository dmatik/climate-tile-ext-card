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
        temp_resolution: 2,
      });
      card.hass = window.__createHass();
      mount.appendChild(card);
    });

    const tempSpan = page.locator("climate-tile-ext-card .climate-tile-ext-temp");
    const badge = page.locator('climate-tile-ext-card ha-tile-badge[slot="badge"]');
    await expect(tempSpan).toHaveText("21.85°");
    await expect(tempSpan).toHaveClass(/resolution-2/);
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
});
