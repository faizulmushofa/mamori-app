export interface ResponsiveMetrics {
  width: number;
  height: number;
  isLandscape: boolean;
  isTablet: boolean;
  isCompactWidth: boolean;
  isCompactHeight: boolean;
  isWideScreen: boolean;
  useLandscapePostCard: boolean;
  feedMaxWidth: number;
  landscapeFeedMaxWidth: number;
  landscapeMediaWidth: number;
  feedCardWidth: number;
  authMaxWidth: number;
  modalMaxWidth: number;
  mapSheetMaxWidth: number;
  heroMediaMaxHeight: number;
  mapControlsRaisedBottom: number;
  useSplitComposer: boolean;
}

export const FEED_INSTAGRAM_MAX_WIDTH = 560;

/**
 * Menghitung metrik tata letak responsif murni dari dimensi jendela (`useWindowDimensions`).
 * Memastikan feed 1 kolom terpusat ala Instagram pada layar lebar/tablet dan proporsi aman saat rotasi landscape.
 */
export function computeResponsiveMetrics(
  width: number,
  height: number
): ResponsiveMetrics {
  const safeWidth = Math.max(320, Number.isFinite(width) ? width : 390);
  const safeHeight = Math.max(320, Number.isFinite(height) ? height : 844);

  const isLandscape = safeWidth > safeHeight;
  const minEdge = Math.min(safeWidth, safeHeight);
  const isTablet = minEdge >= 600 || safeWidth >= 768;
  const isCompactWidth = safeWidth < 380;
  const isCompactHeight = safeHeight < 560;
  const isWideScreen = safeWidth > FEED_INSTAGRAM_MAX_WIDTH;

  const feedCardWidth = Math.min(safeWidth, FEED_INSTAGRAM_MAX_WIDTH);
  const authMaxWidth = isWideScreen ? 460 : safeWidth;
  const modalMaxWidth = isTablet
    ? 500
    : Math.min(safeWidth - 32, 460);

  const useLandscapePostCard = isLandscape && isCompactHeight;
  const landscapeFeedMaxWidth = Math.min(
    Math.max(FEED_INSTAGRAM_MAX_WIDTH, safeWidth - 32),
    760
  );
  const landscapeMediaWidth = Math.min(
    256,
    Math.max(204, Math.round(safeHeight * 0.6))
  );

  const mapSheetMaxWidth = useLandscapePostCard
    ? Math.min(350, Math.round(safeWidth * 0.43))
    : isTablet || isLandscape
    ? Math.min(410, Math.round(safeWidth * 0.46))
    : safeWidth - 32;

  const heroMediaMaxHeight = isLandscape
    ? Math.max(150, Math.min(240, Math.round(safeHeight * 0.42)))
    : Math.min(440, Math.round(feedCardWidth * 0.75));

  const mapControlsRaisedBottom = isTablet || isLandscape ? 76 : 248;

  return {
    width: safeWidth,
    height: safeHeight,
    isLandscape,
    isTablet,
    isCompactWidth,
    isCompactHeight,
    isWideScreen,
    useLandscapePostCard,
    feedMaxWidth: FEED_INSTAGRAM_MAX_WIDTH,
    landscapeFeedMaxWidth,
    landscapeMediaWidth,
    feedCardWidth,
    authMaxWidth,
    modalMaxWidth,
    mapSheetMaxWidth,
    heroMediaMaxHeight,
    mapControlsRaisedBottom,
    useSplitComposer: (isTablet && isLandscape) || (isLandscape && safeWidth >= 720),
  };
}
