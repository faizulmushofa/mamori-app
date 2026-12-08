import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeResponsiveMetrics,
  FEED_INSTAGRAM_MAX_WIDTH,
} from '../lib/actions/responsive.actions.ts';

describe('Kalkulasi tata letak responsif (useResponsiveLayout)', () => {
  test('Ponsel portrait standar (390x844) memakai lebar penuh dan panel peta portrait', () => {
    const metrics = computeResponsiveMetrics(390, 844);

    assert.equal(metrics.isLandscape, false);
    assert.equal(metrics.isTablet, false);
    assert.equal(metrics.isCompactWidth, false);
    assert.equal(metrics.isCompactHeight, false);
    assert.equal(metrics.isWideScreen, false);
    assert.equal(metrics.feedMaxWidth, FEED_INSTAGRAM_MAX_WIDTH);
    assert.equal(metrics.feedCardWidth, 390);
    assert.equal(metrics.authMaxWidth, 390);
    assert.equal(metrics.modalMaxWidth, 358);
    assert.equal(metrics.mapSheetMaxWidth, 358);
    assert.equal(metrics.mapControlsRaisedBottom, 248);
    assert.equal(metrics.useSplitComposer, false);
  });

  test('Ponsel ringkas (< 380dp) menandai isCompactWidth dan tetap menjaga batas minimum 320dp', () => {
    const metrics = computeResponsiveMetrics(360, 740);
    assert.equal(metrics.isCompactWidth, true);
    assert.equal(metrics.feedCardWidth, 360);

    const clamped = computeResponsiveMetrics(0, Number.NaN);
    assert.equal(clamped.width, 320);
    assert.equal(clamped.height, 844);
  });

  test('Rotasi landscape ponsel (844x390) menyesuaikan tinggi media kamera/feed dan posisi kontrol peta', () => {
    const metrics = computeResponsiveMetrics(844, 390);

    assert.equal(metrics.isLandscape, true);
    assert.equal(metrics.isTablet, true);
    assert.equal(metrics.isCompactHeight, true);
    assert.equal(metrics.isWideScreen, true);
    assert.equal(metrics.useLandscapePostCard, true);
    assert.equal(metrics.landscapeFeedMaxWidth, 760);
    assert.equal(metrics.landscapeMediaWidth, Math.round(390 * 0.6));
    // Feed tetap 1 kolom terpusat ala Instagram (maxWidth 560)
    assert.equal(metrics.feedCardWidth, FEED_INSTAGRAM_MAX_WIDTH);
    assert.equal(metrics.authMaxWidth, 460);
    assert.equal(metrics.modalMaxWidth, 500);
    assert.equal(metrics.heroMediaMaxHeight, Math.round(390 * 0.42));
    assert.equal(metrics.mapControlsRaisedBottom, 76);
    assert.equal(metrics.useSplitComposer, true);
  });

  test('Tablet / layar lebar (1024x768) memusatkan feed 1 kolom selebar 560dp ala Instagram', () => {
    const metrics = computeResponsiveMetrics(1024, 768);

    assert.equal(metrics.isLandscape, true);
    assert.equal(metrics.isTablet, true);
    assert.equal(metrics.isCompactHeight, false);
    assert.equal(metrics.useLandscapePostCard, false);
    assert.equal(metrics.isWideScreen, true);
    assert.equal(metrics.feedCardWidth, 560);
    assert.equal(metrics.mapSheetMaxWidth, 410);
    assert.equal(metrics.modalMaxWidth, 500);
    assert.equal(metrics.heroMediaMaxHeight, 240);
  });
});
