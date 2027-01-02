import { ClimateTileExtCard } from "./card";
import {
  ClimateTileExtCoreConfigEditor,
  CORE_CONFIG_EDITOR_TAG,
} from "./core-config-editor";
import { ClimateTileExtCardEditor } from "./editor";
import { version } from "../package.json";

declare global {
  interface Window {
    customCards: Array<Record<string, unknown>>;
  }
}

console.groupCollapsed(
  `%c CLIMATE-TILE-EXT-CARD %c v${version}`,
  "color: white; background: #FF8100; font-weight: bold",
  "color: #FF8100; font-weight: bold"
);
console.log("Readme:", "https://github.com/dmatik/climate-tile-ext-card");
console.groupEnd();

if (!customElements.get("climate-tile-ext-card")) {
  customElements.define("climate-tile-ext-card", ClimateTileExtCard);
}
if (!customElements.get("climate-tile-ext-card-editor")) {
  customElements.define(
    "climate-tile-ext-card-editor",
    ClimateTileExtCardEditor
  );
}
if (!customElements.get(CORE_CONFIG_EDITOR_TAG)) {
  customElements.define(CORE_CONFIG_EDITOR_TAG, ClimateTileExtCoreConfigEditor);
}

const cardDef = {
  type: "climate-tile-ext-card",
  name: "Climate Tile Extension Card",
  description:
    "Extends the Home Assistant Climate Tile card with optional current temperature display in the icon circle",
  preview: true,
  documentationURL: "https://github.com/dmatik/climate-tile-ext-card",
  configurable: true,
};

window.customCards = window.customCards || [];
if (
  !window.customCards.some(
    (card) => (card as { type?: string }).type === cardDef.type
  )
) {
  window.customCards.push(cardDef);
}
