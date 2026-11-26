import { BiomePalette } from './palette';
import { drawPixelLine } from './pixelRenderer';
import { BiomeId, LevelProp, WORLD_VIEW_H, WORLD_VIEW_W } from '../game/types';

function lerpColor(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  return `rgb(${Math.round(ar + (br - ar) * t)},${Math.round(ag + (bg - ag) * t)},${Math.round(ab + (bb - ab) * t)})`;
}

// Exquisite painterly pixel-art parallax skies, volumetric God Rays, ocean horizons,
// mine stalactites, lava waterfalls, and sunset temples — unique per biome!
export function drawBiomeBackground(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  p: BiomePalette,
  camX: number,
  t: number
): void {
  const W = WORLD_VIEW_W;
  const H = WORLD_VIEW_H;

  // 1. Rich multi-step sky gradient with subtle pixel dithering bands
  const bands = 24;
  const bandH = Math.ceil(H / bands);
  for (let i = 0; i < bands; i++) {
    const ratio = i / (bands - 1);
    ctx.fillStyle =
      ratio < 0.48
        ? lerpColor(p.skyTop, p.skyMid, ratio / 0.48)
        : lerpColor(p.skyMid, p.skyBottom, (ratio - 0.48) / 0.52);
    ctx.fillRect(0, i * bandH, W, bandH + 1);
  }

  // 2. Biome Celestial Body / Cave Vault Ceiling
  if (biome === 'mine') {
    // Subterranean cavern vault ceiling & hanging stalactites!
    ctx.fillStyle = '#0d101f';
    ctx.fillRect(0, 0, W, 18);
    for (let x = 0; x < W; x += 2) {
      const wx = x + camX * 0.25;
      const stal = Math.round(14 + Math.sin(wx * 0.06) * 8 + Math.sin(wx * 0.17) * 5);
      ctx.fillStyle = '#181e36';
      ctx.fillRect(x, 0, 2, stal);
      ctx.fillStyle = '#283254';
      ctx.fillRect(x, stal - 3, 2, 3);
    }
    // Distant sparkling cave crystals on far wall
    for (let i = 0; i < 16; i++) {
      const cx = ((((i * 57 - camX * 0.18) % W) + W) % W);
      const cy = 62 + ((i * 29) % 75);
      const glow = 0.4 + 0.5 * Math.sin(t * 3 + i * 1.9);
      ctx.fillStyle = i % 3 === 0 ? `rgba(125,245,255,${glow})` : i % 3 === 1 ? `rgba(218,130,255,${glow})` : `rgba(255,115,155,${glow})`;
      ctx.fillRect(Math.round(cx), cy, 3, 6);
      ctx.fillRect(Math.round(cx) - 2, cy + 2, 7, 2);
    }
  } else {
    // Twinkling stars in Forest / Volcano embers / Sunset glow
    if (biome === 'forest') {
      for (let i = 0; i < 32; i++) {
        const sx = (i * 43 + 11) % W;
        const sy = 8 + ((i * 23) % 86);
        const tw = Math.sin(t * 2.6 + i * 1.8) > 0.15;
        ctx.fillStyle = tw ? '#eafcff' : '#6c98b5';
        ctx.fillRect(sx, sy, tw ? 2 : 1, tw ? 2 : 1);
      }
    }

    // Radiant Sun / Crescent Moon / Giant Twilight Sunset Disc
    const sunX = biome === 'ruins' ? 236 : biome === 'dock' ? 278 : 264;
    const sunY = biome === 'ruins' ? 104 : 52;
    const r = biome === 'ruins' ? 26 : 14;
    ctx.fillStyle = p.sunHalo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, r * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, r, 0, Math.PI * 2);
    ctx.fill();
    if (biome === 'forest') {
      ctx.fillStyle = p.skyTop;
      ctx.beginPath();
      ctx.arc(sunX + 6, sunY - 4, r - 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered volumetric diagonal God Rays (Sunbeams / Moonlight shafts!)
    ctx.save();
    ctx.fillStyle = p.godRayColor;
    for (let i = 0; i < 4; i++) {
      const rx = ((i * 115 + t * 4 - camX * 0.05) % (W + 120)) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 28, 0);
      ctx.lineTo(rx - 32, H);
      ctx.lineTo(rx - 66, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sculpted fluffy Stardew pixel clouds
    for (let i = 0; i < 6; i++) {
      const baseW = 46 + (i % 3) * 18;
      const spd = 2.8 + (i % 2) * 1.6;
      const wrap = W + 90;
      const cx = ((((i * 94 + t * spd - camX * 0.07) % wrap) + wrap) % wrap) - 45;
      const cy = 22 + (i % 3) * 20;
      const rx = Math.round(cx);
      ctx.fillStyle = p.cloudShadow;
      ctx.fillRect(rx + 4, cy + 7, baseW - 6, 6);
      ctx.fillStyle = p.cloudLight;
      ctx.fillRect(rx + 2, cy + 4, baseW - 4, 6);
      ctx.fillRect(rx + 8, cy, baseW - 16, 6);
      ctx.fillRect(rx + 14, cy - 3, Math.max(10, baseW - 30), 4);
    }
  }

  // 3. Smooth organic pixel-contour Far Mountains / Distant Islands / Lava Falls (0.14x)
  const farOff = camX * 0.14;
  if (biome === 'dock') {
    // Tropical sunlit sea horizon + distant islands + bobbing sailboats + seagulls!
    const horizonY = 148;
    ctx.fillStyle = '#2d93bd';
    ctx.fillRect(0, horizonY, W, H - horizonY);
    // Sparkling water reflection bands
    for (let row = 0; row < 14; row++) {
      const sy = horizonY + 3 + row * 5;
      const shimmerX = Math.round((((row * 47 + t * 12 - camX * 0.2) % W) + W) % W);
      ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(180,248,255,0.35)';
      ctx.fillRect(shimmerX, sy, 18 + (row % 3) * 8, 1);
    }
    // Distant tropical volcanic islands
    for (let x = 0; x < W; x += 2) {
      const wx = x + farOff;
      const island = Math.max(0, Math.sin(wx * 0.014) * 22 + Math.sin(wx * 0.031) * 9 - 8);
      if (island > 0) {
        ctx.fillStyle = p.farHill;
        ctx.fillRect(x, Math.round(horizonY - island), 2, Math.ceil(island));
      }
    }
    // Cute tiny sailboats on the sea horizon
    for (let i = 0; i < 3; i++) {
      const bx = Math.round((((i * 155 + t * 5 - camX * 0.18) % (W + 40)) + (W + 40)) % (W + 40) - 20);
      const by = horizonY + 4 + Math.round(Math.sin(t * 2.5 + i) * 1.5);
      ctx.fillStyle = '#7a4524';
      ctx.fillRect(bx, by, 12, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 5, by - 9, 2, 9);
      ctx.fillRect(bx + 7, by - 7, 3, 6);
      ctx.fillStyle = '#f25c54';
      ctx.fillRect(bx + 3, by - 8, 2, 2);
    }
    // Soaring pixel seagulls
    for (let i = 0; i < 4; i++) {
      const gx = Math.round((((i * 118 + t * 18 - camX * 0.22) % (W + 40)) + (W + 40)) % (W + 40) - 20);
      const gy = 38 + (i % 3) * 18 + Math.round(Math.sin(t * 4 + i) * 3);
      const flap = Math.sin(t * 7 + i) > 0 ? -1 : 1;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx, gy, 2, 1);
      ctx.fillRect(gx - 2, gy + flap, 2, 1);
      ctx.fillRect(gx + 2, gy + flap, 2, 1);
    }
  } else {
    // Organic curved mountain range silhouette (NO rigid sharp geometric triangles!)
    for (let x = 0; x < W; x += 2) {
      const wx = x + farOff;
      const ridge =
        Math.sin(wx * 0.011) * 26 +
        Math.sin(wx * 0.025 + 1.4) * 14 +
        Math.cos(wx * 0.048) * 6;
      const peakY = Math.round(142 - ridge);
      ctx.fillStyle = p.farHill;
      ctx.fillRect(x, peakY, 2, H - peakY);
      // Sunlit crest rim / snow highlight on upper peaks
      if (peakY < 118 && (biome === 'farm' || biome === 'ruins')) {
        ctx.fillStyle = biome === 'farm' ? '#dfeaf7' : '#f7b47c';
        ctx.fillRect(x, peakY, 2, 4);
      }
      ctx.fillStyle = p.farHillShade;
      ctx.fillRect(x, peakY + 12, 2, H - peakY);
    }

    // Animated cascading glowing LAVA WATERFALLS in Volcano biome!
    if (biome === 'volcano') {
      for (let i = 0; i < 3; i++) {
        const lx = Math.round((((i * 165 + 45 - farOff) % W) + W) % W);
        ctx.fillStyle = '#e8481c';
        ctx.fillRect(lx, 120, 12, H - 120);
        ctx.fillStyle = '#ff9d2e';
        ctx.fillRect(lx + 2, 120, 8, H - 120);
        const streakY = Math.round((t * 48 + i * 37) % 80);
        ctx.fillStyle = '#fff28c';
        ctx.fillRect(lx + 4, 122 + streakY, 3, 14);
        ctx.fillRect(lx + 6, 150 + ((streakY + 30) % 70), 2, 10);
      }
    }
  }

  // 4. Rolling Midground Hills / Ancient Aqueducts / Mine Arches (0.30x)
  const midOff = camX * 0.3;
  if (biome === 'ruins') {
    // Distant silhouetted stone aqueduct arches against the glowing sunset!
    const archSpan = 48;
    const startA = Math.floor(midOff / archSpan) - 1;
    for (let idx = startA; idx < startA + 12; idx++) {
      const ax = Math.round(idx * archSpan - midOff);
      ctx.fillStyle = p.midHillShade;
      ctx.fillRect(ax, 134, 10, 110);
      ctx.fillRect(ax, 130, archSpan, 10);
      ctx.fillStyle = p.midHill;
      ctx.fillRect(ax, 130, archSpan, 3);
    }
  } else if (biome !== 'dock') {
    for (let x = 0; x < W; x += 2) {
      const wx = x + midOff;
      const h = 166 + Math.sin(wx * 0.016) * 14 + Math.sin(wx * 0.039 + 0.8) * 6;
      const iy = Math.round(h);
      ctx.fillStyle = p.midHill;
      ctx.fillRect(x, iy, 2, 8);
      ctx.fillStyle = p.midHillShade;
      ctx.fillRect(x, iy + 8, 2, H - iy);
    }
  }

  // 5. Near Parallax Foliage / Rock Columns (0.52x)
  if (biome !== 'dock') {
    const span = 34;
    const startIdx = Math.floor((camX * 0.52) / span) - 2;
    for (let idx = startIdx; idx < startIdx + 17; idx++) {
      const tx = Math.round(idx * span - camX * 0.52);
      const hash = Math.abs(((idx * 73856093) ^ 19349663) % 97);
      const th = 22 + (hash % 18);
      const baseY = 196;
      if (biome === 'forest') {
        for (let r = 0; r < th; r += 3) {
          const w = 4 + Math.round((r / th) * 18);
          ctx.fillStyle = p.nearTree;
          ctx.fillRect(tx - Math.floor(w / 2), baseY - th + r, w, 4);
        }
      } else if (biome === 'mine' || biome === 'volcano') {
        ctx.fillStyle = p.nearTree;
        ctx.fillRect(tx - 6, baseY - th - 12, 12, th + 60);
        ctx.fillStyle = p.nearTreeHighlight;
        ctx.fillRect(tx - 6, baseY - th - 12, 3, th + 60);
      } else {
        ctx.fillStyle = p.nearTree;
        ctx.fillRect(tx - 11, baseY - th, 22, th + 54);
        ctx.fillRect(tx - 14, baseY - th + 4, 28, th + 50);
        ctx.fillStyle = p.nearTreeHighlight;
        ctx.fillRect(tx - 9, baseY - th + 1, 14, 5);
      }
    }
  }
}

export function drawBiomeProp(
  ctx: CanvasRenderingContext2D,
  prop: LevelProp,
  camX: number,
  camY: number,
  biome: BiomeId,
  t: number
): void {
  const x = Math.round(prop.x - camX);
  const y = Math.round(prop.y - camY);
  if (x < -120 || x > WORLD_VIEW_W + 120) return;

  switch (prop.kind) {
    case 'farmhouse': {
      ctx.fillStyle = '#5c3328';
      ctx.fillRect(x + 62, y - 66, 10, 22);
      ctx.fillStyle = '#8f4f3c';
      ctx.fillRect(x + 63, y - 65, 8, 20);
      for (let i = 0; i < 3; i++) {
        const phase = (t * 0.7 + i * 0.33) % 1;
        const px = Math.round(x + 66 + Math.sin(phase * 5) * 4);
        const py = Math.round(y - 68 - phase * 24);
        const sz = Math.round(3 + phase * 3);
        ctx.fillStyle = `rgba(255, 250, 238, ${(1 - phase) * 0.7})`;
        ctx.fillRect(px, py, sz, sz);
      }
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 6, y - 40, 74, 40);
      ctx.fillStyle = '#c48141';
      ctx.fillRect(x + 8, y - 38, 70, 38);
      ctx.fillStyle = '#9c5d2c';
      for (let wy = y - 33; wy < y; wy += 5) ctx.fillRect(x + 8, wy, 70, 1);
      ctx.fillStyle = '#75685f';
      ctx.fillRect(x + 7, y - 6, 72, 6);
      for (let r = 0; r < 24; r++) {
        const inset = Math.floor((23 - r) * 1.15);
        ctx.fillStyle = '#4d201a';
        ctx.fillRect(x + inset - 2, y - 62 + r, 88 - inset * 2, 1);
        ctx.fillStyle = r % 4 === 0 ? '#8c372b' : '#b84b39';
        ctx.fillRect(x + inset, y - 61 + r, Math.max(0, 84 - inset * 2), 1);
      }
      ctx.fillStyle = '#f0c778';
      ctx.fillRect(x + 2, y - 39, 82, 2);
      ctx.fillStyle = '#452212';
      ctx.fillRect(x + 20, y - 24, 15, 24);
      ctx.fillStyle = '#7d4421';
      ctx.fillRect(x + 22, y - 22, 11, 22);
      ctx.fillStyle = '#ffd966';
      ctx.fillRect(x + 30, y - 12, 2, 2);
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 46, y - 26, 20, 15);
      ctx.fillStyle = '#ffe58c';
      ctx.fillRect(x + 48, y - 24, 16, 11);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(x + 49, y - 23, 6, 4);
      ctx.fillStyle = '#6c3b1c';
      ctx.fillRect(x + 55, y - 24, 2, 11);
      ctx.fillRect(x + 48, y - 19, 16, 2);
      ctx.fillStyle = '#693818';
      ctx.fillRect(x + 45, y - 11, 22, 4);
      ctx.fillStyle = '#5eb041';
      ctx.fillRect(x + 46, y - 13, 20, 3);
      ctx.fillStyle = '#eb5454';
      ctx.fillRect(x + 48, y - 14, 2, 2);
      ctx.fillRect(x + 56, y - 14, 2, 2);
      ctx.fillRect(x + 62, y - 14, 2, 2);
      break;
    }

    case 'windmill': {
      ctx.fillStyle = '#452314';
      ctx.fillRect(x + 6, y - 62, 26, 62);
      ctx.fillStyle = '#bd7b42';
      ctx.fillRect(x + 8, y - 60, 22, 60);
      ctx.fillStyle = '#965a2b';
      for (let wy = y - 54; wy < y; wy += 6) ctx.fillRect(x + 8, wy, 22, 1);
      ctx.fillStyle = '#a33c2e';
      ctx.fillRect(x + 5, y - 70, 28, 10);
      ctx.fillRect(x + 10, y - 76, 18, 6);
      ctx.fillRect(x + 15, y - 80, 8, 4);
      const hubX = x + 19;
      const hubY = y - 56;
      const baseAngle = t * 0.9;
      for (let i = 0; i < 4; i++) {
        const a = baseAngle + (i * Math.PI) / 2;
        const ex = hubX + Math.cos(a) * 28;
        const ey = hubY + Math.sin(a) * 28;
        drawPixelLine(ctx, hubX, hubY, ex, ey, '#4f2814', 2);
        const px = -Math.sin(a) * 5;
        const py = Math.cos(a) * 5;
        drawPixelLine(
          ctx,
          hubX + Math.cos(a) * 8 + px,
          hubY + Math.sin(a) * 8 + py,
          ex + px,
          ey + py,
          '#f5e5c0',
          2
        );
      }
      ctx.fillStyle = '#f2c977';
      ctx.fillRect(hubX - 2, hubY - 2, 5, 5);
      break;
    }

    case 'lighthouse': {
      // Red-and-white striped coastal Lighthouse with sweeping golden beam!
      ctx.fillStyle = '#382424';
      ctx.fillRect(x + 4, y - 74, 24, 74);
      for (let band = 0; band < 6; band++) {
        ctx.fillStyle = band % 2 === 0 ? '#fff6e8' : '#db4242';
        ctx.fillRect(x + 6, y - 12 - band * 12, 20, 12);
      }
      // Lantern gallery top
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(x + 2, y - 78, 28, 5);
      ctx.fillRect(x + 6, y - 90, 20, 12);
      ctx.fillStyle = '#fff5a3';
      ctx.fillRect(x + 8, y - 88, 16, 9);
      ctx.fillStyle = '#c93838';
      ctx.fillRect(x + 4, y - 95, 24, 6);
      ctx.fillRect(x + 10, y - 100, 12, 5);
      // Rotating translucent beacon beam!
      const beamDir = Math.sin(t * 1.4);
      ctx.fillStyle = 'rgba(255, 246, 165, 0.22)';
      ctx.beginPath();
      ctx.moveTo(x + 16, y - 84);
      ctx.lineTo(x + 16 + beamDir * 90, y - 100);
      ctx.lineTo(x + 16 + beamDir * 90, y - 66);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'palm_tree': {
      // Swaying tropical beach palm tree with coconuts!
      const sway = Math.round(Math.sin(t * 2 + prop.x * 0.06) * 2);
      for (let i = 0; i < 8; i++) {
        const bend = Math.round(Math.sin(i * 0.35) * 4) + Math.round((i / 8) * sway);
        ctx.fillStyle = '#5c381f';
        ctx.fillRect(x + 12 + bend, y - 6 - i * 6, 7, 7);
        ctx.fillStyle = i % 2 === 0 ? '#a86b3a' : '#8a532a';
        ctx.fillRect(x + 13 + bend, y - 6 - i * 6, 5, 5);
      }
      const topX = x + 16 + sway;
      const topY = y - 54;
      // 4 arched pixel palm fronds
      const fronds = [
        [-18, 4],
        [-14, -10],
        [18, 4],
        [14, -10],
      ];
      for (const [fx, fy] of fronds) {
        drawPixelLine(ctx, topX, topY, topX + fx, topY + fy, '#2d7a36', 4);
        drawPixelLine(ctx, topX, topY - 1, topX + fx * 0.85, topY + fy - 1, '#66c74a', 2);
      }
      // Coconuts
      ctx.fillStyle = '#5c3118';
      ctx.fillRect(topX - 3, topY + 2, 4, 4);
      ctx.fillRect(topX + 1, topY + 3, 4, 4);
      break;
    }

    case 'seashell': {
      ctx.fillStyle = '#ffbfd4';
      ctx.fillRect(x + 2, y - 5, 7, 5);
      ctx.fillStyle = '#fff5f8';
      ctx.fillRect(x + 3, y - 4, 5, 2);
      ctx.fillStyle = '#ff8b66';
      ctx.fillRect(x + 14, y - 4, 4, 4);
      break;
    }

    case 'crystal_cluster': {
      // Glittering multi-colored mine crystal formation!
      const pulse = 0.2 + Math.sin(t * 4 + prop.x) * 0.1;
      ctx.fillStyle = `rgba(128, 244, 255, ${pulse})`;
      ctx.fillRect(x - 4, y - 26, 26, 26);
      ctx.fillStyle = '#25395e';
      ctx.fillRect(x + 4, y - 22, 8, 22);
      ctx.fillRect(x + 12, y - 16, 7, 16);
      ctx.fillRect(x - 1, y - 13, 6, 13);
      ctx.fillStyle = '#6ceeff';
      ctx.fillRect(x + 5, y - 21, 5, 20);
      ctx.fillStyle = '#d482ff';
      ctx.fillRect(x + 13, y - 15, 5, 14);
      ctx.fillStyle = '#ff72a8';
      ctx.fillRect(x, y - 12, 4, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 6, y - 19, 2, 6);
      ctx.fillRect(x + 14, y - 13, 2, 4);
      break;
    }

    case 'mine_support': {
      ctx.fillStyle = '#381e12';
      ctx.fillRect(x, y - 62, 6, 62);
      ctx.fillRect(x + 44, y - 62, 6, 62);
      ctx.fillRect(x - 2, y - 64, 54, 7);
      ctx.fillStyle = '#874f29';
      ctx.fillRect(x + 1, y - 60, 4, 60);
      ctx.fillRect(x + 45, y - 60, 4, 60);
      ctx.fillRect(x, y - 63, 50, 5);
      // Hanging warm mine lantern!
      ctx.fillStyle = '#ffe578';
      ctx.fillRect(x + 23, y - 55, 5, 6);
      ctx.fillStyle = 'rgba(255,228,120,0.22)';
      ctx.fillRect(x + 15, y - 62, 20, 20);
      break;
    }

    case 'lava_pillar': {
      ctx.fillStyle = '#211319';
      ctx.fillRect(x + 2, y - 50, 16, 50);
      ctx.fillStyle = '#472c33';
      ctx.fillRect(x + 4, y - 48, 12, 48);
      // Glowing magma fissures running up the obsidian pillar!
      ctx.fillStyle = '#ff7324';
      ctx.fillRect(x + 8, y - 44, 2, 40);
      ctx.fillRect(x + 10, y - 28, 3, 2);
      ctx.fillStyle = '#ffe56b';
      ctx.fillRect(x + 8, y - 34 + Math.round(Math.sin(t * 5) * 2), 2, 8);
      break;
    }

    case 'tree_oak': {
      ctx.fillStyle = '#422214';
      ctx.fillRect(x + 11, y - 34, 12, 34);
      ctx.fillStyle = '#854f2b';
      ctx.fillRect(x + 13, y - 34, 8, 34);
      ctx.fillStyle = '#a6693c';
      ctx.fillRect(x + 14, y - 32, 3, 30);
      ctx.fillStyle = '#6c3e20';
      ctx.fillRect(x + 9, y - 4, 16, 4);
      const sway = Math.round(Math.sin(t * 1.6 + prop.x * 0.05));
      const ox = x + sway;
      ctx.fillStyle = '#244c24';
      ctx.fillRect(ox - 2, y - 54, 38, 19);
      ctx.fillRect(ox + 1, y - 61, 32, 29);
      ctx.fillRect(ox + 6, y - 66, 22, 8);
      ctx.fillRect(ox + 10, y - 68, 14, 4);
      ctx.fillStyle = '#468a36';
      ctx.fillRect(ox, y - 53, 34, 15);
      ctx.fillRect(ox + 3, y - 60, 28, 24);
      ctx.fillRect(ox + 8, y - 65, 18, 9);
      ctx.fillStyle = '#75bf45';
      ctx.fillRect(ox + 8, y - 64, 15, 7);
      ctx.fillRect(ox + 2, y - 55, 13, 8);
      ctx.fillRect(ox + 17, y - 56, 13, 8);
      ctx.fillStyle = '#b4e86a';
      ctx.fillRect(ox + 9, y - 64, 8, 3);
      ctx.fillStyle = '#e84d45';
      ctx.fillRect(ox + 9, y - 43, 3, 3);
      ctx.fillRect(ox + 23, y - 47, 3, 3);
      ctx.fillRect(ox + 16, y - 54, 3, 3);
      break;
    }

    case 'tree_pine': {
      ctx.fillStyle = '#38221d';
      ctx.fillRect(x + 10, y - 22, 8, 22);
      ctx.fillStyle = '#5e3c31';
      ctx.fillRect(x + 12, y - 22, 4, 22);
      const tiers = [
        { w: 32, yOff: 22, h: 16 },
        { w: 26, yOff: 35, h: 15 },
        { w: 18, yOff: 47, h: 14 },
        { w: 10, yOff: 57, h: 10 },
      ];
      for (const tr of tiers) {
        ctx.fillStyle = '#1b473e';
        ctx.fillRect(x + 14 - tr.w / 2, y - tr.yOff - tr.h, tr.w, tr.h);
        ctx.fillStyle = '#2d6e5a';
        ctx.fillRect(x + 14 - tr.w / 2 + 2, y - tr.yOff - tr.h + 1, tr.w - 6, tr.h - 4);
        ctx.fillStyle = '#51a67e';
        ctx.fillRect(x + 14 - tr.w / 2 + 3, y - tr.yOff - tr.h + 1, Math.max(4, tr.w - 12), 3);
      }
      break;
    }

    case 'sunflower': {
      const sw = Math.round(Math.sin(t * 2.2 + prop.x * 0.1));
      ctx.fillStyle = '#3d782d';
      ctx.fillRect(x + 5, y - 16, 2, 16);
      ctx.fillStyle = '#5ea83c';
      ctx.fillRect(x + 2, y - 9, 4, 2);
      ctx.fillRect(x + 6, y - 6, 4, 2);
      ctx.fillStyle = '#e08b1b';
      ctx.fillRect(x + 1 + sw, y - 24, 10, 10);
      ctx.fillStyle = '#ffda47';
      ctx.fillRect(x + 2 + sw, y - 25, 8, 12);
      ctx.fillRect(x + sw, y - 23, 12, 8);
      ctx.fillStyle = '#5c311b';
      ctx.fillRect(x + 3 + sw, y - 22, 6, 6);
      break;
    }

    case 'flower_red':
    case 'flower_blue': {
      const sw = Math.round(Math.sin(t * 2.8 + prop.x * 0.2));
      ctx.fillStyle = '#479438';
      ctx.fillRect(x + 3, y - 6, 1, 6);
      ctx.fillRect(x + 9, y - 5, 1, 5);
      ctx.fillStyle = prop.kind === 'flower_red' ? '#f05a5a' : '#6ec6ff';
      ctx.fillRect(x + 2 + sw, y - 8, 3, 3);
      ctx.fillRect(x + 8 - sw, y - 7, 3, 3);
      ctx.fillStyle = '#fff59e';
      ctx.fillRect(x + 3 + sw, y - 7, 1, 1);
      ctx.fillRect(x + 9 - sw, y - 6, 1, 1);
      break;
    }

    case 'fence': {
      ctx.fillStyle = '#4a2614';
      ctx.fillRect(x + 2, y - 14, 4, 14);
      ctx.fillRect(x + 18, y - 14, 4, 14);
      ctx.fillRect(x, y - 11, 24, 3);
      ctx.fillRect(x, y - 6, 24, 3);
      ctx.fillStyle = '#c48342';
      ctx.fillRect(x + 3, y - 13, 2, 13);
      ctx.fillRect(x + 19, y - 13, 2, 13);
      ctx.fillRect(x + 1, y - 10, 22, 1);
      ctx.fillRect(x + 1, y - 5, 22, 1);
      break;
    }

    case 'mailbox': {
      ctx.fillStyle = '#4a2614';
      ctx.fillRect(x + 5, y - 16, 4, 16);
      ctx.fillStyle = '#a86734';
      ctx.fillRect(x + 6, y - 15, 2, 15);
      ctx.fillStyle = '#3c4a5c';
      ctx.fillRect(x + 2, y - 22, 11, 7);
      ctx.fillStyle = '#6c829e';
      ctx.fillRect(x + 3, y - 21, 9, 4);
      ctx.fillStyle = '#e84848';
      ctx.fillRect(x + 10, y - 25, 2, 5);
      ctx.fillRect(x + 12, y - 25, 3, 2);
      break;
    }

    case 'lantern': {
      ctx.fillStyle = '#3d2215';
      ctx.fillRect(x + 6, y - 28, 3, 28);
      ctx.fillRect(x + 6, y - 28, 8, 2);
      ctx.fillStyle = '#754629';
      ctx.fillRect(x + 7, y - 27, 1, 27);
      ctx.fillStyle = '#2d2326';
      ctx.fillRect(x + 10, y - 26, 6, 8);
      const flicker = Math.sin(t * 9 + prop.x) > -0.3;
      ctx.fillStyle = flicker ? '#ffe87c' : '#ffb84d';
      ctx.fillRect(x + 11, y - 24, 4, 5);
      ctx.fillStyle = '#fffce0';
      ctx.fillRect(x + 12, y - 23, 2, 2);
      break;
    }

    case 'giant_mushroom_bg': {
      ctx.fillStyle = '#3f2e47';
      ctx.fillRect(x + 12, y - 26, 10, 26);
      ctx.fillStyle = '#d6c3df';
      ctx.fillRect(x + 14, y - 26, 6, 26);
      ctx.fillStyle = '#361f52';
      ctx.fillRect(x + 2, y - 40, 30, 15);
      ctx.fillRect(x + 6, y - 44, 22, 5);
      ctx.fillStyle = '#7b55b8';
      ctx.fillRect(x + 4, y - 39, 26, 12);
      ctx.fillRect(x + 8, y - 43, 18, 5);
      ctx.fillStyle = '#8ef5ff';
      ctx.fillRect(x + 8, y - 38, 4, 3);
      ctx.fillRect(x + 18, y - 41, 4, 3);
      ctx.fillRect(x + 22, y - 34, 4, 3);
      break;
    }

    case 'ruin_pillar': {
      ctx.fillStyle = '#4a3d38';
      ctx.fillRect(x + 2, y - 44, 14, 44);
      ctx.fillStyle = '#9c8976';
      ctx.fillRect(x + 4, y - 42, 10, 42);
      ctx.fillStyle = '#c4b199';
      ctx.fillRect(x + 4, y - 42, 3, 40);
      ctx.fillStyle = '#7d6b5d';
      ctx.fillRect(x, y - 46, 18, 5);
      ctx.fillStyle = '#8aa844';
      ctx.fillRect(x + 2, y - 46, 8, 3);
      ctx.fillRect(x + 4, y - 43, 3, 6);
      break;
    }

    case 'ruin_arch': {
      ctx.fillStyle = '#4a3d38';
      ctx.fillRect(x, y - 56, 10, 56);
      ctx.fillRect(x + 36, y - 56, 10, 56);
      ctx.fillRect(x - 2, y - 62, 50, 12);
      ctx.fillStyle = '#9c8976';
      ctx.fillRect(x + 2, y - 54, 6, 54);
      ctx.fillRect(x + 38, y - 54, 6, 54);
      ctx.fillRect(x, y - 60, 46, 8);
      ctx.fillStyle = '#c4b199';
      ctx.fillRect(x + 2, y - 59, 42, 2);
      ctx.fillStyle = '#8aa844';
      ctx.fillRect(x + 6, y - 61, 14, 3);
      ctx.fillRect(x + 30, y - 61, 10, 4);
      break;
    }

    case 'signpost': {
      ctx.fillStyle = '#3f2010';
      ctx.fillRect(x + 6, y - 20, 4, 20);
      ctx.fillRect(x, y - 22, 18, 10);
      ctx.fillStyle = '#c98642';
      ctx.fillRect(x + 7, y - 19, 2, 19);
      ctx.fillRect(x + 1, y - 21, 15, 8);
      ctx.fillStyle = '#f2cc84';
      ctx.fillRect(x + 2, y - 20, 13, 2);
      ctx.fillStyle = '#5c2e14';
      ctx.fillRect(x + 4, y - 17, 8, 1);
      ctx.fillRect(x + 10, y - 18, 2, 3);
      break;
    }

    case 'bush': {
      const c1 = biome === 'ruins' ? '#6d8239' : '#3a7a34';
      const c2 = biome === 'ruins' ? '#95ab4a' : '#65b044';
      ctx.fillStyle = '#254a22';
      ctx.fillRect(x, y - 10, 20, 10);
      ctx.fillRect(x + 3, y - 13, 14, 4);
      ctx.fillStyle = c1;
      ctx.fillRect(x + 1, y - 9, 18, 8);
      ctx.fillStyle = c2;
      ctx.fillRect(x + 4, y - 12, 10, 5);
      ctx.fillStyle = '#f25c5c';
      ctx.fillRect(x + 5, y - 7, 2, 2);
      ctx.fillRect(x + 13, y - 8, 2, 2);
      break;
    }

    case 'campfire': {
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 2, y - 5, 16, 5);
      ctx.fillStyle = '#8c512a';
      ctx.fillRect(x + 4, y - 4, 12, 3);
      const f = Math.round(Math.sin(t * 14) * 2);
      ctx.fillStyle = '#eb5e28';
      ctx.fillRect(x + 5, y - 12 + f, 10, 8 - f);
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(x + 7, y - 15 - f, 6, 10 + f);
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(x + 9, y - 9, 3, 4);
      break;
    }

    case 'anvil_station': {
      // Stardew Blacksmith Wooden Worktable + Glowing Iron Anvil + Sword Rack!
      ctx.fillStyle = '#3b1e0f';
      ctx.fillRect(x + 2, y - 16, 30, 16);
      ctx.fillStyle = '#a86432';
      ctx.fillRect(x + 4, y - 14, 26, 5);
      ctx.fillStyle = '#6e3d1c';
      ctx.fillRect(x + 5, y - 9, 4, 9);
      ctx.fillRect(x + 25, y - 9, 4, 9);
      // Heavy Iron Anvil on top
      ctx.fillStyle = '#2d3142';
      ctx.fillRect(x + 8, y - 24, 18, 8);
      ctx.fillStyle = '#6b7594';
      ctx.fillRect(x + 6, y - 24, 22, 4);
      ctx.fillStyle = '#c4cde0';
      ctx.fillRect(x + 8, y - 24, 14, 1);
      // Warm glowing ember forge beside anvil
      const flick = Math.sin(t * 11) > 0;
      ctx.fillStyle = flick ? '#ff912b' : '#eb5324';
      ctx.fillRect(x + 25, y - 19, 5, 5);
      ctx.fillStyle = '#fff3a3';
      ctx.fillRect(x + 26, y - 18, 2, 2);
      break;
    }

    case 'jett_nest': {
      // Cozy Plush Cat Cushion Bed + Fish-Treat Bowl + Hanging Ribbon Stand!
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 2, y - 10, 26, 10);
      ctx.fillStyle = '#e86882';
      ctx.fillRect(x + 3, y - 9, 24, 8);
      ctx.fillStyle = '#ffadc2';
      ctx.fillRect(x + 6, y - 8, 18, 5);
      // Little wooden sign with cat ears!
      ctx.fillStyle = '#5c3119';
      ctx.fillRect(x + 28, y - 22, 3, 22);
      ctx.fillStyle = '#f5d48a';
      ctx.fillRect(x + 22, y - 28, 14, 9);
      ctx.fillRect(x + 22, y - 31, 3, 3);
      ctx.fillRect(x + 33, y - 31, 3, 3);
      ctx.fillStyle = '#5c2e14';
      ctx.fillRect(x + 25, y - 25, 2, 2);
      ctx.fillRect(x + 31, y - 25, 2, 2);
      // Fish bowl
      ctx.fillStyle = '#5ab4e6';
      ctx.fillRect(x + 10, y - 14, 8, 4);
      ctx.fillStyle = '#ffe56b';
      ctx.fillRect(x + 12, y - 15, 4, 2);
      break;
    }

    case 'xiaojing_stall': {
      // Blue-and-white striped Stardew farmer's market stall!
      ctx.fillStyle = '#472515';
      ctx.fillRect(x + 2, y - 36, 4, 36);
      ctx.fillRect(x + 42, y - 36, 4, 36);
      ctx.fillRect(x + 2, y - 16, 44, 16);
      ctx.fillStyle = '#b87236';
      ctx.fillRect(x + 4, y - 14, 40, 14);
      ctx.fillStyle = '#e8ba6d';
      ctx.fillRect(x + 4, y - 15, 40, 2);
      // Striped canopy awning
      for (let s = 0; s < 8; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#3f84d6' : '#fff8e8';
        ctx.fillRect(x + s * 6, y - 42, 6, 9);
      }
      ctx.fillStyle = '#294d80';
      ctx.fillRect(x, y - 43, 48, 2);
      // Goods on counter (golden totem & red mushroom jar!)
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(x + 10, y - 20, 6, 5);
      ctx.fillStyle = '#e34848';
      ctx.fillRect(x + 30, y - 20, 6, 5);
      break;
    }

    case 'jukebox': {
      // Retro Stardew Wooden Musical Jukebox with glowing equalizer lights!
      ctx.fillStyle = '#3b1e10';
      ctx.fillRect(x + 4, y - 30, 20, 30);
      ctx.fillRect(x + 6, y - 34, 16, 5);
      ctx.fillStyle = '#9c4529';
      ctx.fillRect(x + 6, y - 28, 16, 26);
      ctx.fillStyle = '#ffd866';
      ctx.fillRect(x + 7, y - 32, 14, 4);
      const bar1 = 3 + Math.round(Math.abs(Math.sin(t * 7)) * 6);
      const bar2 = 3 + Math.round(Math.abs(Math.cos(t * 9)) * 6);
      ctx.fillStyle = '#7ef2ff';
      ctx.fillRect(x + 8, y - 14 - bar1, 4, bar1);
      ctx.fillStyle = '#ff96c4';
      ctx.fillRect(x + 15, y - 14 - bar2, 4, bar2);
      ctx.fillStyle = '#5c3119';
      ctx.fillRect(x + 8, y - 11, 12, 8);
      break;
    }

    case 'trophy_board': {
      // Wooden Achievement & Medal Display Board!
      ctx.fillStyle = '#3d1f0e';
      ctx.fillRect(x + 4, y - 30, 3, 30);
      ctx.fillRect(x + 29, y - 30, 3, 30);
      ctx.fillRect(x + 1, y - 34, 34, 22);
      ctx.fillStyle = '#d9b06e';
      ctx.fillRect(x + 3, y - 32, 30, 18);
      // Mini gold medals pinned on board
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ffe052' : '#7ef2ff';
        ctx.fillRect(x + 6 + i * 6, y - 28, 4, 5);
        ctx.fillStyle = '#e84848';
        ctx.fillRect(x + 7 + i * 6, y - 23, 2, 3);
      }
      break;
    }

    case 'boss_rush_pillar': {
      // Grand Crowned Boss Rush Colosseum Stone Monolith!
      ctx.fillStyle = '#382a38';
      ctx.fillRect(x + 4, y - 42, 22, 42);
      ctx.fillStyle = '#7c6a7d';
      ctx.fillRect(x + 6, y - 40, 18, 40);
      ctx.fillStyle = '#b59eb8';
      ctx.fillRect(x + 7, y - 38, 4, 36);
      const glow = Math.sin(t * 5) > -0.2;
      ctx.fillStyle = glow ? '#ff668a' : '#c77dff';
      ctx.fillRect(x + 12, y - 30, 6, 12);
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(x + 8, y - 46, 14, 5);
      ctx.fillRect(x + 9, y - 49, 3, 3);
      ctx.fillRect(x + 14, y - 50, 3, 4);
      ctx.fillRect(x + 19, y - 49, 3, 3);
      break;
    }

    case 'departure_gate': {
      // Sunny Stardew Adventure Archway Signpost!
      ctx.fillStyle = '#3f2010';
      ctx.fillRect(x + 2, y - 40, 5, 40);
      ctx.fillRect(x + 35, y - 40, 5, 40);
      ctx.fillRect(x - 2, y - 46, 46, 12);
      ctx.fillStyle = '#c98642';
      ctx.fillRect(x + 3, y - 38, 3, 38);
      ctx.fillRect(x + 36, y - 38, 3, 38);
      ctx.fillRect(x, y - 44, 42, 8);
      ctx.fillStyle = '#fff0b3';
      ctx.fillRect(x + 6, y - 42, 30, 4);
      // Swirling portal sparkle beneath arch
      const p = 0.22 + Math.sin(t * 4) * 0.1;
      ctx.fillStyle = `rgba(126, 242, 255, ${p})`;
      ctx.fillRect(x + 8, y - 34, 26, 34);
      break;
    }
  }
}

export function drawBiomeWeather(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  camX: number,
  t: number
): void {
  if (biome === 'forest') {
    // Gentle diagonal bioluminescent twilight drizzle!
    ctx.fillStyle = 'rgba(150, 245, 255, 0.32)';
    for (let i = 0; i < 22; i++) {
      const rx = ((((i * 37 - t * 48 - camX * 0.5) % WORLD_VIEW_W) + WORLD_VIEW_W) % WORLD_VIEW_W);
      const ry = ((((i * 29 + t * 145) % WORLD_VIEW_H) + WORLD_VIEW_H) % WORLD_VIEW_H);
      ctx.fillRect(Math.round(rx), Math.round(ry), 1, 7);
    }
  } else if (biome === 'dock') {
    // Soft sea-breeze air ribbons sweeping across the sunny beach!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    for (let i = 0; i < 8; i++) {
      const wx = ((((i * 73 - t * 65 - camX * 0.4) % WORLD_VIEW_W) + WORLD_VIEW_W) % WORLD_VIEW_W);
      const wy = 42 + ((i * 23) % 130) + Math.sin(t * 2 + i) * 6;
      ctx.fillRect(Math.round(wx), Math.round(wy), 14, 1);
    }
  } else if (biome === 'volcano') {
    // Rising volcanic ash & glowing embers!
    for (let i = 0; i < 18; i++) {
      const ax = ((((i * 41 + Math.sin(t * 2 + i) * 16 - camX * 0.6) % WORLD_VIEW_W) + WORLD_VIEW_W) % WORLD_VIEW_W);
      const ay = ((((i * 31 - t * 38) % WORLD_VIEW_H) + WORLD_VIEW_H) % WORLD_VIEW_H);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 196, 82, 0.72)' : 'rgba(64, 34, 34, 0.45)';
      ctx.fillRect(Math.round(ax), Math.round(ay), 2, 2);
    }
  } else if (biome === 'mine') {
    // Twinkling subterranean crystal prism glints!
    for (let i = 0; i < 12; i++) {
      const gx = ((((i * 59 - camX * 0.35) % WORLD_VIEW_W) + WORLD_VIEW_W) % WORLD_VIEW_W);
      const gy = 26 + ((i * 37) % 150);
      const twinkle = Math.sin(t * 5 + i * 1.9);
      if (twinkle > 0.55) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(140, 245, 255, 0.75)' : 'rgba(220, 150, 255, 0.75)';
        ctx.fillRect(Math.round(gx) - 2, Math.round(gy), 5, 1);
        ctx.fillRect(Math.round(gx), Math.round(gy) - 2, 1, 5);
      }
    }
  }
}
