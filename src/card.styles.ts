import { css } from "lit";

export default css`
  :host {
    display: block;
    height: 100%;
  }
  hui-tile-card {
    display: block;
    height: 100%;
  }
`;

/**
 * Styles injected into the inner `<hui-tile-card>` Shadow DOM to replace the
 * native `<ha-state-icon slot="icon">` with the numeric temperature reading
 * while inheriting HA core's `--tile-icon-color` (HVAC state colors).
 */
export const INJECTED_ICON_STYLES = `
  ha-tile-icon[data-climate-tile-ext-temp] > ha-state-icon[slot="icon"],
  ha-tile-icon[data-climate-tile-ext-temp] > ha-tile-image[slot="icon"],
  ha-tile-icon[data-climate-tile-ext-temp] [slot="badge"],
  ha-tile-icon[data-climate-tile-ext-temp] ha-tile-badge,
  ha-tile-container:has(ha-tile-icon[data-climate-tile-ext-temp]) ha-tile-badge,
  ha-tile-container:has(ha-tile-icon[data-climate-tile-ext-temp]) [slot="badge"] {
    display: none !important;
  }
  .climate-tile-ext-temp {
    display: block;
    line-height: 1;
    text-box-trim: trim-both;
    text-box-edge: cap alphabetic;
    text-align: center;
    white-space: nowrap;
    direction: ltr;
    user-select: none;
    -webkit-user-select: none;
    pointer-events: none;
    font-family: var(--ha-font-family-body, "Roboto", sans-serif);
    font-weight: var(--ha-font-weight-medium, 500);
    font-variant-numeric: tabular-nums;
    letter-spacing: -1px;
    color: var(--tile-icon-color);
    transition: color 180ms ease-in-out;
  }
  .climate-tile-ext-temp.inactive {
    color: var(--primary-text-color, var(--tile-icon-color));
  }
  .climate-tile-ext-temp.resolution-0 {
    font-size: 18px;
  }
  .climate-tile-ext-temp.resolution-0.compact {
    font-size: 16px;
  }
  .climate-tile-ext-temp.resolution-1 {
    font-size: 15px;
  }
  .climate-tile-ext-temp.resolution-1.compact {
    font-size: 13px;
  }
`;

export const INJECTED_TILE_ICON_SHADOW_STYLES = `
  :host([data-climate-tile-ext-temp]) slot[name="badge"],
  :host([data-climate-tile-ext-temp]) ha-tile-badge,
  :host([data-climate-tile-ext-temp]) .badge {
    display: none !important;
  }
`;
