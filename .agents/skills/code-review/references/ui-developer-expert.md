# UI Developer Expert — Review Rubric

You are reviewing `climate-tile-ext-card` through the lens of an expert Frontend / UI / Lit Web Components engineer.

## Focus Areas

1. **Lit 3 & Web Component Craft**
   - Proper use of `@property({ attribute: false })` vs `@state()` to prevent attribute reflection bugs and redundant re-renders.
   - Clean Lit templates using `nothing` and deterministic rendering where needed.
   - Shadow DOM encapsulation respected; injected styles inside `<hui-tile-card>` are idempotent and scoped cleanly to `ha-tile-icon[data-climate-tile-ext-temp]` and `.climate-tile-ext-temp`.

2. **Home Assistant Theming & Styles**
   - Inspect `src/card.styles.ts` and `src/editor.styles.ts`.
   - Inherit `--tile-icon-color` from `<ha-tile-icon>` (which HA core sets from climate HVAC state colors or user-configured color) rather than hardcoding colors.
   - Ensure readability and contrast in both **light and dark themes** and custom HA themes.
   - Keep `.climate-tile-ext-temp` typography (`resolution-0`: 18px, `resolution-1`: 15px, `resolution-2`: 12px, `tabular-nums`, `direction: ltr`) centered and crisp inside the circular icon.

3. **Layout, Responsiveness & RTL Support**
   - Verify behavior across HA **Sections** (grid), **Masonry**, and narrow mobile viewports.
   - Check **RTL (Right-to-Left)** compatibility — `climate-tile-ext-card` actively supports Hebrew (`he` in `src/localize.ts`), while keeping numeric temperature values `direction: ltr`.
   - Ensure `ha-card` height / grid sizing is never broken by the wrapper element.

4. **Interaction States & Accessibility (a11y)**
   - Ensure `ha-tile-icon` interaction (`icon_tap_action`), `ha-tile-badge`, and card features remain clickable and accessible when temperature-in-icon is active.
   - Graceful visual fallback to the standard climate icon when `show_temperature_in_icon` is off or the external sensor is unavailable/unknown.
