# Climate Tile Extension Card

[![Marketplace Default](https://img.shields.io/badge/Marketplace-Default-orange.svg?style=for-the-badge&logo=home-assistant&logoColor=white)](https://www.home-assistant.io/integrations/marketplace/)
[![GitHub Release](https://img.shields.io/github/release/dmatik/climate-tile-ext-card.svg?style=for-the-badge)](https://github.com/dmatik/climate-tile-ext-card/releases)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/dmatik/climate-tile-ext-card/main/images/climate_tile_ext_card_dark.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/dmatik/climate-tile-ext-card/main/images/climate_tile_ext_card.png">
  <img alt="Climate Tile Extension Card" src="https://raw.githubusercontent.com/dmatik/climate-tile-ext-card/main/images/climate_tile_ext_card.png" width="340">
</picture>

A simple extension on top of Home Assistant's built-in **Tile card** for `climate` entities, adding the current temperature inside the icon circle while keeping all native Tile card features.

## Features

- **Native Tile Card**: Inherits all standard Home Assistant Tile card features, layouts, actions, colors, and future updates.
- **Temperature in Icon**: Replaces the icon with the current temperature, colored by the active HVAC state.
- **External Temperature Sensor**: Optionally display the temperature from any `sensor.*` entity instead of the climate entity.
- **Configurable Precision**: Choose `0`, `1` (default), or `2` decimal places.
- **Visual Editor**: Full native Tile card editor with an added **Temperature Display** section.

## Installation

> **Requires Home Assistant `2026.2.0` or newer.**

### Marketplace

Climate Tile Extension Card is available in the **Home Assistant Marketplace**.

Use this link to directly go to the repository in the Marketplace:

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=dmatik&repository=climate-tile-ext-card&category=plugin)

_or_

1. Open **Marketplace** in Home Assistant
2. Search for "Climate Tile Extension Card"
3. Click the download/install button.

### Manual

1. Download `climate-tile-ext-card.js` file from the [latest release](https://github.com/dmatik/climate-tile-ext-card/releases).
2. Put `climate-tile-ext-card.js` file into your `config/www/climate-tile-ext-card` folder.
3. Add reference to `climate-tile-ext-card.js` in Dashboard. There are two ways to do that:
    - **Using UI:** _Settings_ → _Dashboards_ → _More Options icon_ → _Resources_ → _Add Resource_ → Set _Url_ as `/local/climate-tile-ext-card/climate-tile-ext-card.js` → Set _Resource type_ as `JavaScript Module`.
      **Note:** If you do not see the Resources menu, you will need to enable _Advanced Mode_ in your _User Profile_
    - **Using YAML:** Add following code to `lovelace` section.
        ```yaml
        resources:
            - url: /local/climate-tile-ext-card/climate-tile-ext-card.js
              type: module
        ```

## Usage

### UI Editor

This card fully supports the Home Assistant visual UI editor, so you can configure all options without editing YAML.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/dmatik/climate-tile-ext-card/main/images/climate_tile_ext_card_editor_dark.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/dmatik/climate-tile-ext-card/main/images/climate_tile_ext_card_editor.png">
  <img alt="Climate Tile Extension Card UI Editor" src="https://raw.githubusercontent.com/dmatik/climate-tile-ext-card/main/images/climate_tile_ext_card_editor.png" width="440">
</picture>

### Configuration Options

All standard [Home Assistant Tile Card](https://www.home-assistant.io/dashboards/tile/) options and features are supported. The extension adds:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `show_temperature_in_icon` | `boolean` | `true` | Display the current temperature inside the circular icon instead of the icon. |
| `temperature_sensor` | `string` | — | Optional external `sensor.*` entity ID to read the temperature from. Falls back to the standard icon if unavailable. |
| `temp_resolution` | `0 \| 1` | `1` | Number of decimal places to display (`0` or `1`). |

### Example YAML

```yaml
type: custom:climate-tile-ext-card
entity: climate.dummy_ac
show_temperature_in_icon: true
temp_resolution: 1
```

## Development

### 1. Run Home Assistant Container (Docker)

Start a local Home Assistant instance pre-configured with demo entities and the dev card resource:

- **macOS / Linux:**
  ```bash
  npm run start:hass
  ```
- **Windows (PowerShell):**
  ```bash
  npm run start:hass:cmd
  ```

Once started, open Home Assistant at `http://localhost:8123`. To pull the latest Home Assistant Docker image, run `npm run pull:hass`.

#### Pre-release Home Assistant

To try the card on the next release, stop the stable instance, then run:

```bash
npm run pull:hass:beta && npm run start:hass:beta   # release candidate
npm run pull:hass:dev && npm run start:hass:dev     # nightly
```

Each channel runs on its own copy of `.hass_dev` (`.hass_run/beta`, `.hass_run/dev`), created on first start. Delete that folder to copy `.hass_dev` again.

### 2. Run the Development Server

In a separate terminal, install dependencies and start the Vite watch server (serves `dist/climate-tile-ext-card.js` on `http://localhost:4000`):

```bash
npm install
npm run watch
```

### 3. Build & Test

```bash
npm run build     # Production bundle -> dist/climate-tile-ext-card.js
npm test          # Unit tests (Vitest)
npm run test:e2e  # Playwright E2E tests
npm run test:all  # Unit tests + build + E2E tests
```

## Credits

- The [`home-assistant-card`](.agents/skills/home-assistant-card/SKILL.md) AI agent skill is adapted from [Denys Dovhan](https://github.com/denysdovhan)'s [home-assistant-developer](https://github.com/denysdovhan/home-assistant-developer) repository (MIT License).
