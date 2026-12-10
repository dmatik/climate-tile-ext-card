# Climate Tile Extension Card

[![hacs_badge](https://img.shields.io/badge/HACS-Default-orange.svg?style=for-the-badge)](https://github.com/hacs/integration)
[![GitHub Release](https://img.shields.io/github/release/dmatik/climate-tile-ext-card.svg?style=for-the-badge)](https://github.com/dmatik/climate-tile-ext-card/releases)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/dmatik/climate-tile-ext-card/main/images/climate_tile_ext_card_dark.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/dmatik/climate-tile-ext-card/main/images/climate_tile_ext_card.png">
  <img alt="Climate Tile Extension Card" src="https://raw.githubusercontent.com/dmatik/climate-tile-ext-card/main/images/climate_tile_ext_card.png" width="340">
</picture>

A Home Assistant custom Lovelace card that **directly extends** the core Home Assistant **Climate Tile card** (`hui-tile-card`).

Because it wraps and delegates to Home Assistant's real `hui-tile-card` and `hui-tile-card-editor`, all core Tile card features (HVAC modes, target temperature, fan/preset/swing modes, badges, layouts, tap/hold actions, HVAC state colors, and future Home Assistant updates) work natively and stay automatically in sync.

## Features

- **100% Core Tile Card Compatibility**: Inherits every feature, layout, and future update of Home Assistant's native `tile` card.
- **Current Temperature in Icon Circle** (`show_temperature_in_icon`): Optionally replaces the main icon inside the circular badge with the current temperature, styled cleanly with tabular numerals and automatically colored using Home Assistant's climate HVAC state colors (`heat`, `cool`, `auto`, `dry`, `fan_only`), or the primary text color when `off`/inactive for readability.
- **External Temperature Sensor** (`temperature_sensor`): Optionally use any `sensor.*` entity for the displayed temperature instead of the climate entity's `current_temperature` attribute (falls back to the standard climate icon if the sensor is unavailable).
- **Configurable Precision** (`temp_resolution`): Choose `0`, `1` (default), or `2` decimal places with matching font scaling (`18px`, `15px`, `12px`).
- **Full Visual Editor Support**: Includes a dedicated **Temperature Display** section alongside the full native Home Assistant Tile Card editor.

## Installation

### HACS (Recommended)

1. Open HACS in Home Assistant.
2. Add `https://github.com/dmatik/climate-tile-ext-card` as a custom repository (Category: **Dashboard** / **Lovelace**).
3. Install **Climate Tile Extension Card** and reload your browser.

### Manual

1. Download `climate-tile-ext-card.js` from the latest [GitHub Release](https://github.com/dmatik/climate-tile-ext-card/releases).
2. Copy it to `<config>/www/climate-tile-ext-card.js`.
3. Add `/local/climate-tile-ext-card.js` as a Lovelace resource (type: `JavaScript Module`).

## Configuration

All standard [Home Assistant Tile Card](https://www.home-assistant.io/dashboards/tile/) options and features are supported. The extension adds:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `show_temperature_in_icon` | `boolean` | `true` | Display the current temperature inside the circular icon instead of the icon. |
| `temperature_sensor` | `string` | — | Optional external `sensor.*` entity ID to read the temperature from. Falls back to the standard icon if unavailable. |
| `temp_resolution` | `0 \| 1 \| 2` | `1` | Number of decimal places to display (`0`, `1`, or `2`). |

### Example YAML

```yaml
type: custom:climate-tile-ext-card
entity: climate.living_room
show_temperature_in_icon: true
temperature_sensor: sensor.living_room_temperature
temp_resolution: 1
features:
  - type: climate-hvac-modes
  - type: target-temperature
```

## Development

```bash
npm install
npm test          # Unit tests (Vitest)
npm run build     # Production bundle -> dist/climate-tile-ext-card.js
npm run test:e2e  # Playwright E2E tests
npm run test:all  # Unit tests + build + E2E tests
```
