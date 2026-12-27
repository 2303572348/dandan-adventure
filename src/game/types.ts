import type { TimeTrial } from './timeTrial';

// Native HD canvas resolution (1280x720) with crisp 3x zoomed pixel-art world!
export const HD_WIDTH = 1280;
export const HD_HEIGHT = 720;
export const WORLD_ZOOM = 3;
export const WORLD_VIEW_W = Math.ceil(HD_WIDTH / WORLD_ZOOM); // ~427 logical world px
export const WORLD_VIEW_H = Math.ceil(HD_HEIGHT / WORLD_ZOOM); // 240 logical world px
export const TILE_SIZE = 16;

export const GRAVITY = 790;
export const MAX_FALL_SPEED = 380;
export const PLAYER_SPEED = 122;
export const PLAYER_ACCEL = 1080;
export const PLAYER_AIR_ACCEL = 780;
export const PLAYER_FRICTION = 980;
export const JUMP_VELOCITY = -308;
export const COYOTE_TIME = 0.12;
export const JUMP_BUFFER_TIME = 0.13;

export const DASH_DURATION = 0.15;
export const DASH_SPEED = 355;
export const DASH_COOLDOWN = 0.72;
export const DASH_BUFFER_TIME = 0.10;
export const COUNTER_WINDOW = .95;
export const JETT_LIFT_TIME = .32;
export const JETT_STRIKE_TIME = .21;

export const ATTACK_DURATION = 0.24;
export const ATTACK_BUFFER_TIME = 0.19;
export const ATTACK_ACTIVE_START = 0.025;
export const ATTACK_ACTIVE_END = 0.18;
export const COMBO_RESET_WINDOW = 0.65;
export const COMBO_COUNTER_DECAY = 3.8;

export const PLAYER_INVULN_TIME = 1.1;
export const MAX_MUSHROOM_POUCH = 3;
export const BUFF_DURATION = 10;
export const BOSS_INTRO_DURATION = 1.85;

export type Facing = 1 | -1;

export const enum TileType {
  Air = 0,
  Ground = 1,
  Brick = 2,
  OneWayWood = 3,
  OneWayMushroom = 4,
  Water = 5,
  Lava = 6,
}

export type BiomeId = 'farm' | 'dock' | 'forest' | 'mine' | 'volcano' | 'ruins';

export type GameMode =
  | 'title'
  | 'playing'
  | 'paused'
  | 'trial_finish'
  | 'stage_clear'
  | 'victory'
  | 'gameover';

export type WeaponKind =
  | 'sword'
  | 'slingshot'
  | 'boomerang'
  | 'wand'
  | 'hammer'
  | 'pumpkin';

export type MushroomKind = 'red' | 'glow' | 'golden';

export type WeaponLevel = 1 | 2 | 3;

export type JettCostume = 'none' | 'scarf' | 'bow' | 'straw_hat' | 'eyepatch' | 'crown';

export type JettUltimateKind = 'whirlwind' | 'meteor';

export type BgmTrackId = 'auto' | 'homestead' | BiomeId | 'boss';

export type HomesteadStationKind =
  | 'blacksmith'
  | 'jett_nest'
  | 'xiaojing_stall'
  | 'jukebox'
  | 'achievements'
  | 'boss_rush'
  | 'departure';

export type HomesteadModalKind = HomesteadStationKind | null;

export type BlessingId =
  | 'dash_fire'
  | 'pogo_lightning'
  | 'giant_blade'
  | 'jett_frenzy'
  | 'harvest_basket'
  | 'vamp_strawhat'
  | 'totem_nova'
  | 'bond_surge'
  | 'swift_breeze'
  | 'iron_shell'
  | 'gold_magnet'
  | 'star_echo'
  | 'crit_master'
  | 'shield_dash'
  | 'mushroom_feast';

export type AchievementId =
  | 'first_clue'
  | 'all_clues'
  | 'rescue_xiaojing'
  | 'hug_lover'
  | 'combo_master'
  | 'weapon_collector'
  | 'weapon_max'
  | 'jett_fashion'
  | 'jett_bestie'
  | 'ultimate_hero'
  | 'chatterbox_tamer'
  | 'rich_farmer';

export interface SaveStats {
  totalHugs: number;
  bestCombo: number;
  totalKills: number;
  ultimatesUsed: number;
  xiaoJingScolds: number;
  stagesCleared: number;
  bossesDefeated: number;
  bossRushBestTime: number | null;
  bossRushNoHit: boolean;
}

export interface AdventureCheckpoint {
  levelIndex: number;
  tileX: number;
  tileY: number;
}

export interface SaveData {
  version: number;
  chimes: number[];
  coins: number;
  highScore: number;
  clues: ClueId[];
  campfireCheckpoint?: AdventureCheckpoint;
  unlockedWeapons: WeaponKind[];
  weaponLevels: Record<WeaponKind, WeaponLevel>;
  loadout: [WeaponKind, WeaponKind | null];
  activeSlot: 0 | 1;
  xiaoJingRescued: boolean;
  jettAffinityXp: number;
  unlockedCostumes: JettCostume[];
  equippedCostume: JettCostume;
  equippedUltimate: JettUltimateKind;
  boughtTotem: boolean;
  boughtBento: boolean;
  jukeboxTrack: BgmTrackId;
  unlockedAchievements: AchievementId[];
  stats: SaveStats;
}

export interface HomesteadStation {
  kind: HomesteadStationKind;
  tileX: number;
  tileY: number;
  label: string;
  subtitle: string;
}

export interface AchievementToast {
  id: AchievementId;
  title: string;
  reward: number;
  timer: number;
  maxTimer: number;
}

export type ClueId =
  | 'straw_hat'
  | 'shell_whistle'
  | 'star_lantern'
  | 'crystal_notes'
  | 'fire_apron'
  | 'lucky_bell';

export type DialogueSpeaker =
  | 'dandan'
  | 'jett'
  | 'xiaojing'
  | 'boss'
  | 'golem'
  | 'pedestal'
  | 'letter'
  | 'narrator';

export interface DialogueLine {
  speaker: DialogueSpeaker;
  name: string;
  text: string;
}

export type DialoguePostAction =
  | 'none'
  | 'stage_clear'
  | 'start_boss'
  | 'victory';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface WindAfterimage {
  x: number;
  y: number;
  facing: Facing;
  life: number;
  maxLife: number;
  tint?: string;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: Facing;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  hurtTimer: number;
  dashTimer: number;
  dashCooldown: number;
  bufferedDash: { timeLeft: number; facing: Facing } | null;
  canAirDash: boolean;
  canJettJump: boolean;
  liftTimer: number;
  dodgeAvailable: boolean;
  counterTimer: number;
  counterTargetId: number | null;
  guardTimer: number;
  guardCooldown: number;
  bufferedGuard: boolean;
  guardedCounter: boolean;
  dashAfterimages: WindAfterimage[];
  attackTimer: number;
  attackCooldown: number;
  bufferedAttack: { timeLeft: number; downHeld: boolean } | null;
  attackSwingId: number;
  meleeComboStep: 1 | 2 | 3;
  meleeComboWindow: number;
  isDownSlash: boolean;
  pogoBouncedSwingId: number;
  eatTimer: number;
  hugTimer: number;
  idleTime: number;
  animTime: number;
  lastSafeX: number;
  lastSafeY: number;
  weapons: [WeaponKind, WeaponKind | null];
  activeSlot: 0 | 1;
  unlockedWeapons: WeaponKind[];
  weaponLevels: Record<WeaponKind, WeaponLevel>;
  bondEnergy: number;
  hugBondCooldown: number;
  ultimateActiveTimer: number;
  ultimateCutinTimer: number;
  ultimateTickTimer: number;
  ultimateKind: JettUltimateKind;
  pouch: MushroomKind[];
  blessings: BlessingId[];
  vampHealCooldown: number;
  pipeWarpTimer: number;
  pipeWarpPhase: 'none' | 'in' | 'out';
  pipeWarpTarget: Vec2 | null;
  pipeWarpOrigin: Vec2 | null;
  speedBuffTimer: number;
  attackSpeedBuffTimer: number;
  hasTotem: boolean;
  clues: ClueId[];
  comboCount: number;
  comboDecayTimer: number;
  bestCombo: number;
  coins: number;
  score: number;
  defeatedCount: number;
}

export type CatMood = 'calm' | 'lock' | 'pounce' | 'scared' | 'love' | 'mushroom' | 'cozy';
export type CatIdleAction = 'none' | 'loaf' | 'stretch' | 'groom' | 'wander';

export interface CatState {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: Facing;
  onGround: boolean;
  animTime: number;
  mood: CatMood;
  moodTimer: number;
  idleAction: CatIdleAction;
  idleActionTimer: number;
  wanderTargetX: number;
  hugTimer: number;
  assistCooldown: number;
  pounceTimer: number;
  lockedEnemyId: number | null;
  pounceDealtDamage: boolean;
  teamMove: {
    kind: 'lift' | 'strike';
    time: number;
    origin: Vec2;
    target: Vec2;
    enemyId?: number;
  } | null;
  hintMushroomId: number | null;
  afterimages: WindAfterimage[];
  speechText: string;
  speechTimer: number;
  costume: JettCostume;
  affinityLevel: number;
}

export type EnemyKind =
  | 'slime_green'
  | 'slime_blue'
  | 'crab'
  | 'beetle'
  | 'crow'
  | 'shroomling'
  | 'lava_slime'
  | 'rock_golem'
  | 'boss_scarecrow'
  | 'boss_crab'
  | 'boss_mushroom'
  | 'boss_lava_lizard'
  | 'boss_slime';

export interface QueenSweep {
  lane: 'floor' | 'canopy';
  direction: Facing;
  floorY: number;
  returnX: number;
  returnY: number;
}

export interface EnemyState {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: Facing;
  onGround: boolean;
  hp: number;
  maxHp: number;
  contactDamage: number;
  scoreValue: number;
  state: 'patrol' | 'telegraph' | 'charge' | 'jump' | 'recover' | 'hover_cast' | 'wave_windup' | 'staggered';
  stateTimer: number;
  animTime: number;
  hitFlashTimer: number;
  stunTimer: number;
  squashTimer: number;
  lastHitSwingId: number;
  homeX: number;
  homeY: number;
  patrolRadius: number;
  alive: boolean;
  phase: 1 | 2 | 3;
  /** Each lit star protects a marked section of the health bar. */
  ward?: number;
  scarecrowAttack?: { kind: 'charge' } | { kind: 'toss'; landings: Vec2[] };
  captainAttack?: { kind: 'charge' } | { kind: 'slam'; landingX: number; landingY?: number };
  queenSweep?: QueenSweep;
  golemAttack?: { kind: 'boulder'; laneY: number } | { kind: 'slam'; impact: Vec2; drops: Vec2[]; onSeam: boolean };
  lavaAttack?: { kind: 'rush'; laneY: number; stopX: number } | { kind: 'embers'; landings: Vec2[] };
  finalAttack?: { kind: 'charge'; laneY: number } | { kind: 'slam' | 'dive'; landing: Vec2 } | { kind: 'stars'; center: Vec2 };
  encounterBossId?: number;
  isElite?: boolean;
  dropMushroom?: MushroomKind;
  dropWeapon?: WeaponKind;
}

export type ProjectileKind =
  | 'spore'
  | 'spore_current'
  | 'slime_wave'
  | 'boss_star'
  | 'boulder'
  | 'enemy_pumpkin'
  | 'sea_wave'
  | 'magma_ball'
  | 'stalactite'
  | 'acorn'
  | 'star'
  | 'boomerang'
  | 'pumpkin'
  | 'shockwave'
  | 'flame_trail'
  | 'cat_meteor';

export interface Projectile {
  id: number;
  sourceId?: number;
  kind: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  fromEnemy: boolean;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
  deflected: boolean;
  pierceLeft: number;
  bouncesLeft: number;
  returning?: boolean;
  spinAngle?: number;
  hitEnemyIds: number[];
  homing?: boolean;
  explosiveRadius?: number;
  isMiniPumpkin?: boolean;
  stunDuration?: number;
}

export interface MushroomItem {
  encounterBossId?: number;
  id: number;
  kind: MushroomKind;
  x: number;
  y: number;
  w: number;
  h: number;
  bobPhase: number;
  collected: boolean;
}

export interface TotemItem {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  bobPhase: number;
  collected: boolean;
  pickupDelay: number;
}

export interface ChestItem {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  opened: boolean;
  openAnim: number;
  reward: 'totem' | 'bundle' | 'weapon';
  weaponReward?: WeaponKind;
}

export interface WeaponPedestal {
  id: number;
  weapon: WeaponKind;
  x: number;
  y: number;
  w: number;
  h: number;
  bobPhase: number;
  pickedUp: boolean;
}

export interface ClueItem {
  id: number;
  clueId: ClueId;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bobPhase: number;
  collected: boolean;
}

// Mario-inspired Warp Pipes, Retracting Spike Pipes, Updrafts, Moving Platforms, Switches & Breakables!
export interface WarpPipe {
  id: string;
  x: number;
  y: number; // top of pipe rim
  w: number;
  h: number;
  destX: number;
  destY: number;
  style: 'green' | 'copper' | 'stone' | 'obsidian';
  label?: string;
}

export interface SpikePipe {
  id: number;
  x: number;
  y: number; // top of pipe rim
  w: number;
  h: number;
  cycleOffset: number;
  extended: boolean;
  warning: boolean;
}

export interface UpdraftZone {
  x: number;
  y: number;
  w: number;
  h: number;
  strength: number;
  style: 'wind' | 'steam' | 'heat';
}

export interface MovingPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  speed: number;
  phase: number;
  prevX: number;
  prevY: number;
  style: 'wood' | 'raft' | 'minecart' | 'obsidian';
}

export interface SwitchPlate {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  pressed: boolean;
  bridgeTiles: Array<{ tx: number; ty: number; tile: TileType }>;
  label: string;
}

export interface BreakableProp {
  id: number;
  kind: 'barrel' | 'crate' | 'crystal' | 'pumpkin_box';
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  broken: boolean;
  drop: 'coins' | 'red' | 'glow' | 'golden';
}

export interface CheckpointCampfire {
  id: number;
  tileX: number;
  tileY: number;
  lit: boolean;
}

export interface JettTutorialZone {
  id: string;
  minTileX: number;
  maxTileX: number;
  text: string;
  triggered: boolean;
}

export type PropKind =
  | 'farmhouse'
  | 'windmill'
  | 'lighthouse'
  | 'palm_tree'
  | 'sunflower'
  | 'flower_red'
  | 'flower_blue'
  | 'seashell'
  | 'pier_railing'
  | 'fence'
  | 'mailbox'
  | 'lantern'
  | 'tree_oak'
  | 'tree_pine'
  | 'giant_mushroom_bg'
  | 'firefly_lantern'
  | 'crystal_cluster'
  | 'crystal_seam'
  | 'mine_support'
  | 'lava_pillar'
  | 'vent_grate'
  | 'soup_pot'
  | 'ruin_pillar'
  | 'ruin_arch'
  | 'signpost'
  | 'bush'
  | 'campfire'
  | 'anvil_station'
  | 'jett_nest'
  | 'xiaojing_stall'
  | 'jukebox'
  | 'trophy_board'
  | 'boss_rush_pillar'
  | 'departure_gate';

export interface LevelProp {
  kind: PropKind;
  x: number;
  y: number;
  layer: 'back' | 'front';
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  glow?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size?: number;
  life: number;
  maxLife: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  facing: Facing;
  life: number;
  maxLife: number;
  isCatClaw?: boolean;
  isFinisher?: boolean;
  isDownSlash?: boolean;
  isHammer?: boolean;
}

export interface EnemySpawn {
  kind: EnemyKind;
  tileX: number;
  tileY: number;
  patrolRadius?: number;
  isElite?: boolean;
  dropMushroom?: MushroomKind;
  dropWeapon?: WeaponKind;
}

export interface MushroomSpawn {
  kind: MushroomKind;
  tileX: number;
  tileY: number;
}

export interface ChestSpawn {
  tileX: number;
  tileY: number;
  reward: 'totem' | 'bundle' | 'weapon';
  weaponReward?: WeaponKind;
}

export interface WeaponPedestalSpawn {
  weapon: WeaponKind;
  tileX: number;
  tileY: number;
}

export interface ClueSpawn {
  clueId: ClueId;
  name: string;
  tileX: number;
  tileY: number;
}

export interface LevelDefinition {
  index: number;
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  biome: BiomeId;
  widthTiles: number;
  heightTiles: number;
  tiles: TileType[][];
  spawnTile: Vec2;
  checkpoints: Vec2[];
  goalTileX: number;
  hasBoss: boolean;
  bossArenaStartTileX?: number;
  stageBossKind?: EnemyKind;
  bossTitle?: string;
  bossSubtitle?: string;
  sealPedestalTileX?: number;
  xiaoJingTile?: Vec2;
  enemies: EnemySpawn[];
  mushrooms: MushroomSpawn[];
  chests: ChestSpawn[];
  weaponPedestals: WeaponPedestalSpawn[];
  clues: ClueSpawn[];
  pipes: WarpPipe[];
  spikePipes: Array<{ tileX: number; topTileY: number; heightTiles: number; cycleOffset: number }>;
  updrafts: Array<{ tileX: number; topTileY: number; widthTiles: number; heightTiles: number; style: 'wind' | 'steam' | 'heat' }>;
  movingPlatforms: Array<{
    startTileX: number;
    startTileY: number;
    endTileX: number;
    endTileY: number;
    widthTiles: number;
    speed: number;
    style: 'wood' | 'raft' | 'minecart' | 'obsidian';
  }>;
  switches: Array<{
    tileX: number;
    tileY: number;
    bridgeTiles: Array<{ tx: number; ty: number; tile: TileType }>;
    label: string;
  }>;
  breakables: Array<{
    kind: 'barrel' | 'crate' | 'crystal' | 'pumpkin_box';
    tileX: number;
    tileY: number;
    drop: 'coins' | 'red' | 'glow' | 'golden';
  }>;
  tutorials?: Array<{ id: string; minTileX: number; maxTileX: number; text: string }>;
  props: LevelProp[];
}

export interface InputSnapshot {
  skipDialogue?: boolean;
  left: boolean;
  right: boolean;
  downHeld: boolean;
  downPressed: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  attackPressed: boolean;
  attackHeld?: boolean;
  dashPressed: boolean;
  eatPressed: boolean;
  interactPressed: boolean; // F key: Swap weapon / Seal / Chest / Hug Jett
  switchWeaponPressed: boolean; // Q key
  selectSlot: 0 | 1 | null; // 1 / 2 weapon slot in gameplay
  selectLevelIndex: number | null; // 1..6 on title/pause
  journalPressed: boolean; // Tab
  ultimatePressed: boolean; // R during gameplay: Human-Cat Bond Ultimate!
  homesteadPressed: boolean; // B key: Return to Homestead Hub
  restartPressed: boolean; // R on gameover
  pausePressed: boolean;
  confirmPressed: boolean;
}

export interface GameAudioEvents {
  windChime?: boolean;
  jettJump?: boolean;
  perfectDodge?: boolean;
  scarfParry?: boolean;
  wardBreak?: boolean;
  teamStrike?: boolean;
  jump?: boolean;
  dash?: boolean;
  slash?: boolean;
  slashFinisher?: boolean;
  pogoBounce?: boolean;
  shootSlingshot?: boolean;
  throwBoomerang?: boolean;
  castWand?: boolean;
  hammerSlam?: boolean;
  pumpkinShoot?: boolean;
  explosion?: boolean;
  switchWeapon?: boolean;
  weaponPickup?: boolean;
  hitEnemy?: boolean;
  critHit?: boolean;
  enemyDefeated?: boolean;
  crateBreak?: boolean;
  playerHurt?: boolean;
  catMeow?: boolean;
  catPurr?: boolean;
  eatMushroom?: boolean;
  pickupMushroom?: boolean;
  buffPickup?: boolean;
  chestOpen?: boolean;
  totemPickup?: boolean;
  totemRevive?: boolean;
  pipeWarp?: boolean;
  switchClick?: boolean;
  checkpointLit?: boolean;
  campfireHeal?: boolean;
  clueFound?: boolean;
  shellWhistle?: boolean;
  sealOpen?: boolean;
  bossTransform?: boolean;
  deflect?: boolean;
  bossSlam?: boolean;
  stageClear?: boolean;
  victory?: boolean;
  gameover?: boolean;
  ultimateCast?: boolean;
  upgradeForge?: boolean;
  coinSpend?: boolean;
  achievement?: boolean;
  jettTreat?: boolean;
  xiaoJingScold?: boolean;
  bossIntro?: boolean;
  scarecrowWindup?: 'charge' | 'toss';
  armorBlock?: boolean;
  scarecrowLand?: boolean;
  captainWindup?: 'charge' | 'slam';
  captainStagger?: boolean;
  queenWindup?: QueenSweep['lane'];
  queenBlink?: boolean;
  golemWindup?: 'boulder' | 'slam';
  golemSeam?: boolean;
  lavaWindup?: 'rush' | 'embers';
  lavaBackStrike?: boolean;
  finalWindup?: 'charge' | 'slam' | 'dive' | 'stars';
  rescueXiaoJing?: boolean;
  blessingPick?: boolean;
  lightningStrike?: boolean;
}

export interface PersistentProgress {
  clues: ClueId[];
  unlockedWeapons: WeaponKind[];
  weaponLevels: Record<WeaponKind, WeaponLevel>;
  weapons: [WeaponKind, WeaponKind | null];
  activeSlot: 0 | 1;
  hasTotem: boolean;
  pouch: MushroomKind[];
  blessings?: BlessingId[];
  coins: number;
  score: number;
  defeatedCount: number;
  saveData?: SaveData;
}

export interface GameState {
  mode: GameMode;
  isHomestead: boolean;
  isBossRush: boolean;
  adventureBlessings: BlessingId[] | null;
  practice: { wave: number; returnProgress: PersistentProgress } | null;
  trial: TimeTrial | null;
  bossRushWave: number; // 0..5 (6 bosses!)
  bossRushTimer: number;
  bossRushTookDamage: boolean;
  homesteadModal: HomesteadModalKind;
  homesteadStations: HomesteadStation[];
  blessingChoices: BlessingId[]; // Non-empty pauses combat & displays 3-choose-1 Roguelike Blessing modal!
  bossIntroTimer: number;
  bossIntroTitle: string;
  bossIntroSubtitle: string;
  saveData: SaveData;
  achievementToasts: AchievementToast[];
  xiaoJingChatterTimer: number;
  xiaoJingChatterText: string;
  levelIndex: number;
  selectedTitleLevel: number;
  level: LevelDefinition;
  tiles: TileType[][]; // Replace the grid when switches change terrain so the minimap can refresh.
  player: PlayerState;
  cat: CatState;
  enemies: EnemyState[];
  projectiles: Projectile[];
  mushrooms: MushroomItem[];
  totems: TotemItem[];
  chests: ChestItem[];
  weaponPedestals: WeaponPedestal[];
  cluesOnMap: ClueItem[];
  pipes: WarpPipe[];
  spikePipes: SpikePipe[];
  spikePipeTime: number;
  updrafts: UpdraftZone[];
  movingPlatforms: MovingPlatform[];
  switches: SwitchPlate[];
  breakables: BreakableProp[];
  checkpoints: CheckpointCampfire[];
  lastCheckpointId: number | null;
  checkpointHealTimer: number;
  tutorials: JettTutorialZone[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  slashes: SlashEffect[];
  cameraX: number;
  cameraY: number;
  shakeTimer: number;
  shakeIntensity: number;
  hitStopTimer: number;
  warpFlashTimer: number;
  elapsedTime: number;
  stageBannerTimer: number;
  stageClearTimer: number;
  sealUnlocked: boolean;
  bossTriggered: boolean;
  bossMushroomRespawnTimer: number;
  xiaoJingPos: Vec2 | null;
  xiaoJingRescueReady: boolean;
  xiaoJingFreed: boolean;
  totemOverlayTimer: number;
  journalOpen: boolean;
  dialogueQueue: DialogueLine[];
  dialogueCharCount: number;
  dialoguePostAction: DialoguePostAction;
  nextEntityId: number;
}
