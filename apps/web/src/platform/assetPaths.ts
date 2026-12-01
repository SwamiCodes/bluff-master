/**
 * Versioned local asset paths (CARD-DESIGN.md §12, TECH-STACK.md §4).
 * Same-origin local assets only; no runtime CDN dependency for gameplay.
 */
export const ASSET_VERSION = 'v1' as const;

export const ASSET_PATHS = {
  cardsBase: `/assets/cards/${ASSET_VERSION}`,
  cardBack: `/assets/cards/${ASSET_VERSION}/back.svg`,
  cardManifest: `/assets/cards/${ASSET_VERSION}/manifest.json`,
  audioBase: `/assets/audio/${ASSET_VERSION}`,
  fontsBase: `/assets/fonts`,
} as const;
