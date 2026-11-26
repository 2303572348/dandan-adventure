import { CatState, EnemyState, JettCostume } from '../game/types';

export function drawJettCostumeOverlay(
  ctx: CanvasRenderingContext2D,
  costume: JettCostume,
  drawX: number,
  drawY: number,
  cat: CatState,
  t: number
): void {
  if (costume === 'none') return;

  // Compute anchor around Jett's head/neck depending on facing & pose!
  const isLoaf = cat.idleAction === 'loaf' || cat.hugTimer > 0;
  const headX = cat.facing > 0 ? drawX + 16 : drawX + 5;
  const headY = drawY + (isLoaf ? 4 : 2);
  const neckX = cat.facing > 0 ? drawX + 14 : drawX + 7;
  const neckY = drawY + (isLoaf ? 9 : 8);

  if (costume === 'scarf') {
    // Cozy crimson knit scarf wrapped around neck with fluttering tail!
    const flutter = Math.round(Math.sin(t * 9) * 1.2);
    ctx.fillStyle = '#8c1d24';
    ctx.fillRect(neckX - 3, neckY, 7, 3);
    ctx.fillStyle = '#e83b44';
    ctx.fillRect(neckX - 2, neckY, 5, 2);
    const tailX = cat.facing > 0 ? neckX - 6 : neckX + 4;
    ctx.fillStyle = '#e83b44';
    ctx.fillRect(tailX, neckY + 1 + flutter, 4, 2);
    ctx.fillStyle = '#ffe56b';
    ctx.fillRect(tailX + (cat.facing > 0 ? 0 : 3), neckY + 1 + flutter, 1, 2);
  } else if (costume === 'bow') {
    // Cute bright pink ribbon bow between Jett's ears!
    ctx.fillStyle = '#9e2658';
    ctx.fillRect(headX - 3, headY - 2, 7, 4);
    ctx.fillStyle = '#ff6ea8';
    ctx.fillRect(headX - 2, headY - 1, 2, 2);
    ctx.fillRect(headX + 1, headY - 1, 2, 2);
    ctx.fillStyle = '#fff0f7';
    ctx.fillRect(headX, headY - 1, 1, 2);
  } else if (costume === 'straw_hat') {
    // Miniature Stardew farmer straw hat matching Xiao Jing!
    ctx.fillStyle = '#5c3416';
    ctx.fillRect(headX - 5, headY - 1, 11, 2);
    ctx.fillStyle = '#f2cc63';
    ctx.fillRect(headX - 4, headY - 1, 9, 1);
    ctx.fillRect(headX - 3, headY - 4, 7, 3);
    ctx.fillStyle = '#e84848';
    ctx.fillRect(headX - 3, headY - 2, 7, 1);
  } else if (costume === 'eyepatch') {
    // Dashing pirate eyepatch across Jett's front eye!
    ctx.fillStyle = '#241c24';
    ctx.fillRect(headX - 3, headY + 2, 7, 1);
    const patchX = cat.facing > 0 ? headX + 1 : headX - 2;
    ctx.fillRect(patchX, headY + 2, 3, 3);
    ctx.fillStyle = '#ffd852';
    ctx.fillRect(patchX + 1, headY + 3, 1, 1);
  } else if (costume === 'crown') {
    // Gleaming golden cat-king crown with ruby centerpiece!
    ctx.fillStyle = '#7a4510';
    ctx.fillRect(headX - 4, headY - 5, 9, 5);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(headX - 3, headY - 4, 7, 3);
    ctx.fillRect(headX - 3, headY - 6, 2, 2);
    ctx.fillRect(headX, headY - 7, 2, 3);
    ctx.fillRect(headX + 3, headY - 6, 2, 2);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(headX, headY - 3, 2, 2);
  }
}

export function drawCustomBiomeBoss(
  ctx: CanvasRenderingContext2D,
  e: EnemyState,
  sx: number,
  sy: number,
  flash: boolean,
  t: number
): boolean {
  const bob = Math.round(Math.sin(t * 6) * 1.5);
  const sqY = e.squashTimer > 0 ? 2 : 0;
  const f = e.facing;

  if (e.kind === 'boss_scarecrow') {
    // Stage 1 Boss: 暴走南瓜稻草人 (Jack-o'-Lantern Scarecrow King with spinning scythe!)
    const bodyColor = flash ? '#ffffff' : '#c97834';
    const cloakColor = flash ? '#ffffff' : '#573c7a';
    const pumpColor = flash ? '#ffffff' : '#ff7b24';

    // Wooden post & fluttering straw cloak
    ctx.fillStyle = '#3d1f0e';
    ctx.fillRect(sx + 11, sy + 20 + sqY, 8, 14);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(sx + 12, sy + 21 + sqY, 6, 13);
    // Tattered purple farmer poncho
    ctx.fillStyle = '#2e1a47';
    ctx.fillRect(sx + 4, sy + 12 + bob + sqY, 22, 14);
    ctx.fillStyle = cloakColor;
    ctx.fillRect(sx + 5, sy + 13 + bob + sqY, 20, 11);
    // Straw tufts sticking out of sleeves
    ctx.fillStyle = '#f2cc66';
    ctx.fillRect(sx + 1, sy + 15 + bob, 4, 4);
    ctx.fillRect(sx + 25, sy + 15 + bob, 4, 4);
    // Glowing Jack-o'-lantern head!
    ctx.fillStyle = '#471d0c';
    ctx.fillRect(sx + 5, sy + 1 + bob + sqY, 20, 15);
    ctx.fillStyle = pumpColor;
    ctx.fillRect(sx + 6, sy + 2 + bob + sqY, 18, 13);
    ctx.fillStyle = '#ffad42';
    ctx.fillRect(sx + 10, sy + 2 + bob + sqY, 10, 12);
    // Glowing fiery eyes & grin
    ctx.fillStyle = '#fff599';
    ctx.fillRect(sx + 9, sy + 6 + bob + sqY, 3, 3);
    ctx.fillRect(sx + 18, sy + 6 + bob + sqY, 3, 3);
    ctx.fillRect(sx + 9, sy + 11 + bob + sqY, 12, 2);
    // Pointy witch-farmer hat
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(sx + 2, sy + bob + sqY, 26, 3);
    ctx.fillRect(sx + 8, sy - 6 + bob + sqY, 14, 6);
    ctx.fillStyle = '#e84848';
    ctx.fillRect(sx + 8, sy - 1 + bob + sqY, 14, 2);
    // Gleaming curved scythe!
    const swing = e.state === 'charge' ? Math.round(Math.sin(t * 28) * 6) : 0;
    const scX = f > 0 ? sx + 26 : sx - 6;
    ctx.fillStyle = '#6e401f';
    ctx.fillRect(scX + 2, sy + 6 + swing, 3, 22);
    ctx.fillStyle = '#d9ecf5';
    ctx.fillRect(f > 0 ? scX + 3 : scX - 7, sy + 4 + swing, 10, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(f > 0 ? scX + 5 : scX - 5, sy + 5 + swing, 7, 2);
    return true;
  }

  if (e.kind === 'boss_crab') {
    // Stage 2 Boss: 海盗巨钳蟹船长 (Giant Crimson Pirate King Crab!)
    const shell = flash ? '#ffffff' : '#d93832';
    const hi = flash ? '#ffffff' : '#ff7b59';
    const clawSnap = Math.round(Math.sin(t * 9) * 2);

    // 6 thick scuttling crab legs
    ctx.fillStyle = '#6e1b18';
    for (let i = 0; i < 3; i++) {
      const legBob = (Math.floor(t * 10) + i) % 2 === 0 ? 0 : 2;
      ctx.fillRect(sx + 2 + i * 5, sy + 22 - legBob, 3, 6 + legBob);
      ctx.fillRect(sx + 20 + i * 5, sy + 22 - legBob, 3, 6 + legBob);
    }
    // Giant domed armored shell
    ctx.fillStyle = '#4f1414';
    ctx.fillRect(sx + 3, sy + 7 + sqY, 30, 17);
    ctx.fillStyle = shell;
    ctx.fillRect(sx + 4, sy + 8 + sqY, 28, 15);
    ctx.fillStyle = hi;
    ctx.fillRect(sx + 8, sy + 9 + sqY, 20, 5);
    // Pirate Captain Tricorne Hat with Gold Skull!
    ctx.fillStyle = '#241c2e';
    ctx.fillRect(sx + 5, sy + sqY, 26, 7);
    ctx.fillRect(sx + 10, sy - 4 + sqY, 16, 5);
    ctx.fillStyle = '#ffe052';
    ctx.fillRect(sx + 6, sy + 5 + sqY, 24, 2);
    ctx.fillRect(sx + 16, sy - 1 + sqY, 4, 4);
    // Angry eyes (one with pirate eyepatch!)
    ctx.fillStyle = '#fffce0';
    ctx.fillRect(sx + 10, sy + 12 + sqY, 4, 4);
    ctx.fillStyle = '#1d1414';
    ctx.fillRect(sx + 11, sy + 13 + sqY, 2, 2);
    ctx.fillRect(sx + 21, sy + 12 + sqY, 5, 4);
    // Massive snapping twin pirate claws!
    ctx.fillStyle = '#4f1414';
    ctx.fillRect(sx - 6, sy + 6 + clawSnap, 11, 10);
    ctx.fillRect(sx + 31, sy + 6 - clawSnap, 11, 10);
    ctx.fillStyle = '#f25244';
    ctx.fillRect(sx - 5, sy + 7 + clawSnap, 9, 8);
    ctx.fillRect(sx + 32, sy + 7 - clawSnap, 9, 8);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(sx - 2, sy + 10 + clawSnap, 3, 2);
    ctx.fillRect(sx + 35, sy + 10 - clawSnap, 3, 2);
    return true;
  }

  if (e.kind === 'boss_mushroom') {
    // Stage 3 Boss: 幻光菌伞女王 (Bioluminescent Floating Mushroom Queen!)
    const glowPulse = 0.25 + Math.sin(t * 7) * 0.1;
    ctx.fillStyle = `rgba(140, 245, 255, ${glowPulse})`;
    ctx.beginPath();
    ctx.arc(sx + 16, sy + 16, 22, 0, Math.PI * 2);
    ctx.fill();

    // Flowing glowing dress stem
    ctx.fillStyle = '#2d1c45';
    ctx.fillRect(sx + 8, sy + 15 + bob, 16, 17);
    ctx.fillStyle = flash ? '#ffffff' : '#ede0ff';
    ctx.fillRect(sx + 10, sy + 16 + bob, 12, 15);
    // Regal cute eyes
    ctx.fillStyle = '#331c54';
    ctx.fillRect(sx + 12, sy + 20 + bob, 2, 3);
    ctx.fillRect(sx + 18, sy + 20 + bob, 2, 3);
    ctx.fillStyle = '#ff94c2';
    ctx.fillRect(sx + 10, sy + 23 + bob, 2, 2);
    ctx.fillRect(sx + 20, sy + 23 + bob, 2, 2);
    // Huge Royal Glowing Bioluminescent Mushroom Cap!
    ctx.fillStyle = '#261442';
    ctx.fillRect(sx - 2, sy + 3 + bob, 36, 14);
    ctx.fillRect(sx + 4, sy - 2 + bob, 24, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#8b5cf6';
    ctx.fillRect(sx, sy + 4 + bob, 32, 11);
    ctx.fillRect(sx + 6, sy - 1 + bob, 20, 6);
    // Glowing cyan spots & tiny star crown
    ctx.fillStyle = '#8ef7ff';
    ctx.fillRect(sx + 4, sy + 7 + bob, 5, 4);
    ctx.fillRect(sx + 15, sy + 3 + bob, 6, 4);
    ctx.fillRect(sx + 24, sy + 8 + bob, 4, 4);
    ctx.fillStyle = '#ffe566';
    ctx.fillRect(sx + 12, sy - 5 + bob, 8, 4);
    return true;
  }

  if (e.kind === 'boss_lava_lizard') {
    // Stage 5 Boss: 熔岩炎魔蜥 (Armored Magma Salamander with glowing dorsal spikes — pogo S+J its back!)
    const body = flash ? '#ffffff' : '#8f251b';
    const belly = flash ? '#ffffff' : '#ff9633';
    const runBob = e.state === 'charge' ? Math.round(Math.sin(t * 24) * 2) : 0;

    // Thick volcanic tail
    const tailX = f > 0 ? sx - 9 : sx + 37;
    ctx.fillStyle = '#471212';
    ctx.fillRect(tailX, sy + 14 + runBob, 10, 8);
    ctx.fillStyle = '#ff6b1a';
    ctx.fillRect(tailX + 2, sy + 16 + runBob, 6, 4);
    // Heavy armored magma body
    ctx.fillStyle = '#3b1010';
    ctx.fillRect(sx + 1, sy + 7 + sqY + runBob, 36, 18);
    ctx.fillStyle = body;
    ctx.fillRect(sx + 3, sy + 9 + sqY + runBob, 32, 14);
    ctx.fillStyle = belly;
    ctx.fillRect(sx + 6, sy + 18 + sqY + runBob, 26, 5);
    // Glowing incandescent molten dorsal fins along back (visual cue for S+J pogo!)
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ffe566' : '#ff7b24';
      ctx.fillRect(sx + 6 + i * 7, sy + 3 + sqY + runBob, 5, 6);
    }
    // Fierce horned snout & glowing amber eye
    const headX = f > 0 ? sx + 28 : sx - 4;
    ctx.fillStyle = '#3b1010';
    ctx.fillRect(headX, sy + 8 + sqY + runBob, 14, 13);
    ctx.fillStyle = body;
    ctx.fillRect(headX + 1, sy + 9 + sqY + runBob, 12, 11);
    ctx.fillStyle = '#fff599';
    ctx.fillRect(f > 0 ? headX + 7 : headX + 3, sy + 11 + sqY + runBob, 3, 3);
    ctx.fillStyle = '#ffe566';
    ctx.fillRect(f > 0 ? headX + 9 : headX + 1, sy + 17 + sqY + runBob, 3, 2);
    return true;
  }

  return false;
}
