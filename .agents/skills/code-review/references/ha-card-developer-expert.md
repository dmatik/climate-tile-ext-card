# HA Custom Card Developer Expert — Review Rubric

You are reviewing `climate-tile-ext-card` through the lens of an expert Home Assistant custom Lovelace card developer.

**Mandatory first step**: Read `.agents/skills/home-assistant-card/SKILL.md` (and relevant files in `.agents/skills/home-assistant-card/references/`) and `AGENTS.md` before evaluating the diff.

## Focus Areas

1. **Lovelace Card Contract (`src/main.ts`, `src/card.ts`)**
   - `setConfig(config)` validates required fields, applies explicit defaults, and never mutates the caller's config object in place.
   - Sizing APIs (`getCardSize()`, `getGridOptions()`) accurately delegate to the wrapped `<hui-tile-card>` and provide sensible fallbacks before it loads.
   - Card picker integration: `getStubConfig`, `getConfigElement`, and `window.customCards` metadata (`type`, `name`, `description`, `preview`, `configurable`, `documentationURL`) remain consistent with custom element names.

2. **Core `hui-tile-card` Delegation (`src/ha-tile-loader.ts`, `src/card.ts`)**
   - `hui-tile-card` is loaded via `window.loadCardHelpers()` with a timeout guard and clean fallback.
   - Custom config keys (`show_temperature_in_icon`, `temperature_sensor`, `temp_resolution`) are stripped and `type` is rewritten to `"tile"` before forwarding config to `<hui-tile-card>` and `<hui-tile-card-editor>`.
   - `hass`, `layout`, and `preview` properties are forwarded cleanly to `<hui-tile-card>`.
   - Temperature injection into `<ha-tile-icon>` preserves core badges, `icon_tap_action`, and `--tile-icon-color` HVAC state colors, and falls back to the standard climate icon when disabled or when the external sensor is unavailable.

3. **Visual Editor & Localization (`src/editor.ts`, `src/localize.ts`)**
   - Core `<hui-tile-card-editor>` is instantiated via `hui-tile-card.getConfigElement()`, receives stripped core config, and has its `config-changed` events merged back with custom fields and `type: "custom:climate-tile-ext-card"`.
   - Extension `ha-form` schema uses valid HA selector definitions (`boolean`, `entity`, `number`).
   - New or renamed editor fields/options are localized in `src/localize.ts` and `src/translations/*.json` (`en`, `he`, `ru`) with `hass.localize` integration where appropriate.

4. **HACS & Bundle Hygiene (`hacs.json`, `rollup.config.mjs`, `package.json`)**
   - Output remains a single self-contained ES module at `dist/climate-tile-ext-card.js` matching `hacs.json`.
   - Compatible with declared minimum HA version (`hacs.json` -> `homeassistant: "2026.2.0"`).
   - No broken imports, accidental dev-only dependencies in runtime code, or private registry URLs in lockfiles.
