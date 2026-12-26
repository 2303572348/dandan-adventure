import {
  GRAVITY,
  MAX_FALL_SPEED,
  MovingPlatform,
  Rect,
  TILE_SIZE,
  TileType,
} from './types';

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function isSolidTile(tile: TileType): boolean {
  return tile === TileType.Ground || tile === TileType.Brick;
}

export function isOneWayTile(tile: TileType): boolean {
  return tile === TileType.OneWayWood || tile === TileType.OneWayMushroom;
}

export function getTileAt(
  tiles: TileType[][],
  tx: number,
  ty: number
): TileType {
  if (ty < 0) return TileType.Air;
  if (ty >= tiles.length) return TileType.Air;
  const row = tiles[ty];
  if (!row || tx < 0 || tx >= row.length) return TileType.Ground;
  return row[tx];
}

export function isPointInHazardLiquid(
  tiles: TileType[][],
  x: number,
  y: number
): 'water' | 'lava' | null {
  const tx = Math.floor(x / TILE_SIZE);
  const ty = Math.floor(y / TILE_SIZE);
  const t = getTileAt(tiles, tx, ty);
  if (t === TileType.Water) return 'water';
  if (t === TileType.Lava) return 'lava';
  return null;
}

export interface PhysicsBody {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  onGround: boolean;
}

export interface MoveResult {
  hitWallLeft: boolean;
  hitWallRight: boolean;
  hitCeiling: boolean;
  landed: boolean;
  inWater: boolean;
  inLava: boolean;
}

/** Move the feet below just the surface we are standing on. This leaves
 * lower shelves, solid ground and walls collidable on the very next tick. */
export function dropThroughPlatform(
  body: PhysicsBody, tiles: TileType[][], moving: MovingPlatform[],
): boolean {
  if (!body.onGround) return false;
  const feet = body.y + body.h;
  const ty = Math.round(feet / TILE_SIZE);
  const onTileLine = Math.abs(ty * TILE_SIZE - feet) < .1;
  let supported = false;
  const first = Math.floor((body.x + 1) / TILE_SIZE);
  const last = Math.floor((body.x + body.w - 1) / TILE_SIZE);
  for (let tx = first; tx <= last; tx++) {
    // Includes the case of a lift passing immediately above solid ground.
    if (isSolidTile(getTileAt(tiles, tx, Math.floor((feet + 6) / TILE_SIZE)))) return false;
    if (onTileLine && isOneWayTile(getTileAt(tiles, tx, ty))) supported = true;
  }
  for (const mp of moving) {
    if (body.x + body.w <= mp.prevX + 1 || body.x >= mp.prevX + mp.w - 1) continue;
    if (Math.abs(feet - mp.prevY) < .5) supported = true;
  }
  if (!supported) return false;
  body.y += 6;
  body.vy = 95;
  body.onGround = false;
  return true;
}

export function moveAndCollide(
  body: PhysicsBody,
  tiles: TileType[][],
  dt: number,
  applyGravity = true,
  minX = 0,
  maxX = Number.POSITIVE_INFINITY,
  movingPlatforms: MovingPlatform[] = [],
  ignoreOneWayTiles = false
): MoveResult {
  const result: MoveResult = {
    hitWallLeft: false,
    hitWallRight: false,
    hitCeiling: false,
    landed: false,
    inWater: false,
    inLava: false,
  };

  if (applyGravity) {
    body.vy = Math.min(MAX_FALL_SPEED, body.vy + GRAVITY * dt);
  }

  // Carry body along if standing atop a MovingPlatform from previous frame
  if (body.onGround && movingPlatforms.length > 0) {
    for (const mp of movingPlatforms) {
      const horizOverlap = body.x + body.w > mp.prevX + 1 && body.x < mp.prevX + mp.w - 1;
      const standingOnTop = Math.abs(body.y + body.h - mp.prevY) <= 3.5;
      if (horizOverlap && standingOnTop) {
        body.x += mp.x - mp.prevX;
        body.y += mp.y - mp.prevY;
        break;
      }
    }
  }

  // Horizontal pass
  body.x += body.vx * dt;

  if (body.x < minX) {
    body.x = minX;
    body.vx = 0;
    result.hitWallLeft = true;
  }
  const worldPixelWidth = (tiles[0]?.length ?? 0) * TILE_SIZE;
  const clampRight = Math.min(maxX, worldPixelWidth);
  if (body.x + body.w > clampRight) {
    body.x = clampRight - body.w;
    body.vx = 0;
    result.hitWallRight = true;
  }

  const topTile = Math.floor((body.y + 1) / TILE_SIZE);
  const bottomTile = Math.floor((body.y + body.h - 1) / TILE_SIZE);

  if (body.vx > 0) {
    const rightTile = Math.floor((body.x + body.w) / TILE_SIZE);
    for (let ty = topTile; ty <= bottomTile; ty++) {
      if (isSolidTile(getTileAt(tiles, rightTile, ty))) {
        body.x = rightTile * TILE_SIZE - body.w - 0.01;
        body.vx = 0;
        result.hitWallRight = true;
        break;
      }
    }
  } else if (body.vx < 0) {
    const leftTile = Math.floor(body.x / TILE_SIZE);
    for (let ty = topTile; ty <= bottomTile; ty++) {
      if (isSolidTile(getTileAt(tiles, leftTile, ty))) {
        body.x = (leftTile + 1) * TILE_SIZE + 0.01;
        body.vx = 0;
        result.hitWallLeft = true;
        break;
      }
    }
  }

  // Vertical pass
  const prevBottom = body.y + body.h;
  const wasOnGround = body.onGround;
  body.onGround = false;
  body.y += body.vy * dt;

  const leftTile = Math.floor((body.x + 1) / TILE_SIZE);
  const rightTile = Math.floor((body.x + body.w - 1) / TILE_SIZE);

  if (body.vy >= 0) {
    // Check Moving Platforms first (one-way landing)
    for (const mp of movingPlatforms) {
      const horizOverlap = body.x + body.w > mp.x + 1 && body.x < mp.x + mp.w - 1;
      if (horizOverlap && prevBottom <= mp.y + 5 && body.y + body.h >= mp.y) {
        body.y = mp.y - body.h;
        body.vy = 0;
        body.onGround = true;
        if (!wasOnGround) result.landed = true;
        break;
      }
    }

    if (!body.onGround) {
      const footTile = Math.floor((body.y + body.h) / TILE_SIZE);
      for (let tx = leftTile; tx <= rightTile; tx++) {
        const tile = getTileAt(tiles, tx, footTile);
        const tileTop = footTile * TILE_SIZE;
        if (isSolidTile(tile)) {
          body.y = tileTop - body.h;
          body.vy = 0;
          body.onGround = true;
          if (!wasOnGround) result.landed = true;
          break;
        }
        if (!ignoreOneWayTiles && isOneWayTile(tile) && prevBottom <= tileTop + 4) {
          body.y = tileTop - body.h;
          body.vy = 0;
          body.onGround = true;
          if (!wasOnGround) result.landed = true;
          break;
        }
      }
    }
  } else if (body.vy < 0) {
    const headTile = Math.floor(body.y / TILE_SIZE);
    for (let tx = leftTile; tx <= rightTile; tx++) {
      if (isSolidTile(getTileAt(tiles, tx, headTile))) {
        body.y = (headTile + 1) * TILE_SIZE + 0.01;
        body.vy = 0;
        result.hitCeiling = true;
        break;
      }
    }
  }

  const centerX = body.x + body.w * 0.5;
  const footCheckY = body.y + body.h - 2;
  const liquid = isPointInHazardLiquid(tiles, centerX, footCheckY);
  if (liquid === 'water') result.inWater = true;
  if (liquid === 'lava') result.inLava = true;

  return result;
}

export function hasGroundAhead(
  tiles: TileType[][],
  x: number,
  y: number,
  w: number,
  h: number,
  dir: 1 | -1
): boolean {
  const probeX = dir > 0 ? x + w + 3 : x - 3;
  const probeY = y + h + 4;
  const tx = Math.floor(probeX / TILE_SIZE);
  const ty = Math.floor(probeY / TILE_SIZE);
  const tile = getTileAt(tiles, tx, ty);
  return isSolidTile(tile) || isOneWayTile(tile);
}
