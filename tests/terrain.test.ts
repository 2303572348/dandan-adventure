import { describe, expect, it } from 'vitest';
import { terrainSurfaces } from '../src/art/terrain';
import { buildBossRushLevel } from '../src/game/bossRush';
import { buildHomesteadLevel } from '../src/game/homestead';
import { ALL_LEVELS } from '../src/game/levels';
import { isOneWayTile, isSolidTile } from '../src/game/physics';
import { TILE_SIZE, type TileType } from '../src/game/types';

function assertCoverage(tiles: TileType[][]) {
  const painted = tiles.map(row => row.map(() => 0));
  for (const span of terrainSurfaces(tiles)) {
    for (let y = span.y; y < span.y + span.h; y += TILE_SIZE) {
      for (let x = span.x; x < span.x + span.w; x += TILE_SIZE) {
        painted[y / TILE_SIZE][x / TILE_SIZE] += span.bridge ? 1 : 2;
      }
    }
  }
  const expected = tiles.map(row => row.map(tile => isOneWayTile(tile) ? 1 : isSolidTile(tile) ? 2 : 0));
  expect(painted).toEqual(expected);
}

describe('地形与落脚点一致', () => {
  for (const level of [...ALL_LEVELS, buildHomesteadLevel(), buildBossRushLevel()]) {
    it(`${level.shortName} 的平台、实地和悬崖逐格吻合，搭桥后重新计算`, () => {
      const original = terrainSurfaces(level.tiles);
      assertCoverage(level.tiles);
      expect(terrainSurfaces(level.tiles)).toBe(original);
      for (const plate of level.switches) {
        const fresh = level.tiles.map(row => row.slice());
        for (const { tx, ty, tile } of plate.bridgeTiles) fresh[ty][tx] = tile;
        expect(terrainSurfaces(fresh)).not.toBe(original);
        assertCoverage(fresh);
      }
    });
  }
});
