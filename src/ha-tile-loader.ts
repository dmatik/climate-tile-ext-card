import {
  CORE_CONFIG_EDITOR_TAG,
  CORE_HOST_TAG,
  type ClimateTileExtCoreConfigEditor,
} from "./core-config-editor";
import type {
  CardHelpers,
  CoreConfigEditor,
  HuiTileCardEditorElement,
  HuiTileCardElement,
  LovelaceCardConfig,
} from "./types";

let loadPromise: Promise<void> | undefined;

type WindowWithCardHelpers = Window & {
  loadCardHelpers?: () => Promise<CardHelpers>;
};

export function isCoreTileCardLoaded(): boolean {
  return Boolean(customElements.get("hui-tile-card"));
}

/**
 * Home Assistant lazy-loads `hui-tile-card` per view. Triggering
 * `loadCardHelpers().createCardElement({ type: "tile", ... })` ensures the
 * core Tile card and its editor are defined even on views without core Tiles.
 */
export function ensureCoreTileCardLoaded(): Promise<void> {
  if (isCoreTileCardLoaded()) {
    return Promise.resolve();
  }
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = (async () => {
    const loadSequence = async () => {
      try {
        const loadCardHelpers = (window as WindowWithCardHelpers).loadCardHelpers;
        if (loadCardHelpers) {
          const helpers = await loadCardHelpers();
          await Promise.resolve()
            .then(() =>
              helpers?.createCardElement?.({ type: "tile", entity: "sun.sun" })
            )
            .catch(() => undefined);
        }
      } catch {
        // Fall through to customElements.whenDefined
      }

      await customElements.whenDefined("hui-tile-card").catch(() => undefined);
    };

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<void>((resolve) => {
      timeoutId = setTimeout(resolve, 3000);
    });

    try {
      await Promise.race([loadSequence(), timeout]);
    } finally {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
      if (!isCoreTileCardLoaded()) {
        loadPromise = undefined;
      }
    }
  })();

  return loadPromise;
}

export async function createCoreTileCard(
  config: LovelaceCardConfig
): Promise<HuiTileCardElement | null> {
  const loadCardHelpers = (window as WindowWithCardHelpers).loadCardHelpers;
  if (loadCardHelpers) {
    try {
      const helpers = await loadCardHelpers();
      const element = helpers?.createCardElement?.(config);
      if (element) {
        if (!isCoreTileCardLoaded()) {
          await ensureCoreTileCardLoaded();
        }
        if (
          isCoreTileCardLoaded() &&
          typeof (element as HuiTileCardElement).setConfig !== "function" &&
          typeof customElements.upgrade === "function"
        ) {
          customElements.upgrade(element);
        }
        if (
          element.tagName.toLowerCase() === "hui-tile-card" &&
          typeof (element as HuiTileCardElement).setConfig === "function"
        ) {
          return element as HuiTileCardElement;
        }
      }
    } catch {
      // Fall through to direct element creation if defined
    }
  }

  await ensureCoreTileCardLoaded();
  if (!isCoreTileCardLoaded()) {
    return null;
  }

  const element = document.createElement("hui-tile-card") as HuiTileCardElement;
  if (typeof element.setConfig !== "function") {
    return null;
  }
  element.setConfig(config);
  return element;
}

export async function createCoreTileCardEditor(): Promise<HuiTileCardEditorElement | null> {
  await ensureCoreTileCardLoaded();
  const TileCardClass = customElements.get("hui-tile-card") as
    | (CustomElementConstructor & {
        getConfigElement?: () => HTMLElement | Promise<HTMLElement>;
        getConfigEditor?: () => CoreConfigEditor | Promise<CoreConfigEditor>;
      })
    | undefined;

  if (TileCardClass?.getConfigEditor) {
    // Home Assistant 2027.1+: getConfigElement() only loads the form components
    await TileCardClass.getConfigElement?.();
    if (!customElements.get(CORE_HOST_TAG)) {
      return null;
    }
    const element = document.createElement(
      CORE_CONFIG_EDITOR_TAG
    ) as ClimateTileExtCoreConfigEditor;
    element.editor = await TileCardClass.getConfigEditor();
    return element;
  }

  if (!TileCardClass?.getConfigElement) {
    return null;
  }

  const editor = await TileCardClass.getConfigElement();
  return editor as HuiTileCardEditorElement;
}
