import { WORLD_VIEW_H, WORLD_VIEW_W, type BiomeId } from '../game/types';
import { preloadLandmarks } from './landmarks';
import { preloadTerrain } from './terrain';

const landscape = new Map<BiomeId, HTMLImageElement>();
const mist: Record<BiomeId, string> = {
  farm: '#23433c', dock: '#185574', forest: '#0c2246',
  mine: '#080c25', volcano: '#291431', ruins: '#46295c',
};

export function preloadScene(biome: BiomeId): HTMLImageElement | undefined {
  if (typeof Image === 'undefined') return undefined;
  let image = landscape.get(biome);
  if (!image) {
    preloadLandmarks(biome);
    preloadTerrain(biome);
    image = new Image();
    image.decoding = 'async';
    image.src = `${import.meta.env.BASE_URL}art/${biome}.webp`;
    landscape.set(biome, image);
  }
  return image;
}

// The farthest layer moves a fraction of the camera travel. Its ends never
// tile or mirror, even when taking the high route or entering a boss arena.
export function drawPanorama(
  ctx: CanvasRenderingContext2D, biome: BiomeId, camX: number, camY: number, t: number, travel: number,
): boolean {
  const image = preloadScene(biome);
  if (!image?.complete || !image.naturalWidth) return false;
  const h = WORLD_VIEW_H + 14;
  const w = h * image.naturalWidth / image.naturalHeight;
  const progress = Math.min(1, Math.max(0, camX / Math.max(1, travel)));
  const x = (w - WORLD_VIEW_W) * (0.035 + 0.93 * progress);
  const y = Math.min(14, Math.max(0, camY * 0.12));
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(image, -x, -y, w, h);
  const shade = ctx.createLinearGradient(0, 0, 0, WORLD_VIEW_H);
  shade.addColorStop(0, '#08193129');
  shade.addColorStop(0.33, '#13263c00');
  shade.addColorStop(0.72, `${mist[biome]}51`);
  shade.addColorStop(1, `${mist[biome]}ab`);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WORLD_VIEW_W, WORLD_VIEW_H);
  if (biome === 'farm' || biome === 'dock' || biome === 'ruins') {
    // Two flocks at distinct depths. The pairs of stepped wings flap out of phase.
    for (let i = 0; i < 8; i++) {
      const flight = t * (i < 4 ? 11 : 7) - camX * 0.14 + 700 + (i < 4 ? 32 : 318);
      const bx = Math.floor(((flight % 536) + 536) % 536 - 55 + (i % 4) * 9);
      const by = Math.floor((i < 4 ? 57 : 31) + Math.sin(t * 0.8 + i) * 3 + i % 3 * 4 - y);
      const flap = Math.round(Math.sin(t * 8 + i * 4));
      ctx.fillStyle = i < 4 ? '#2934549e' : '#fff7dbb0';
      ctx.fillRect(bx, by, 2, 0.65);
      ctx.fillRect(bx - 1, by + flap, 1.25, 0.75);
      ctx.fillRect(bx + 2, by + flap, 1.25, 0.75);
    }
  }
  ctx.restore();
  return true;
}
