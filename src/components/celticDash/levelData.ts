// Ancient Ireland SMB3-inspired level layout for Celtic Dash
// Internal pixel buffer is 480x270 (16:9), tile size is 16px (30 cols x ~17 rows visible).

export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;
export const TILE = 16;
export const GROUND_Y = 222; // Top surface of primary mossy ground
export const LEVEL_WIDTH = 3680; // ~55 seconds of cheerful sprint

export type BlockKind = 'rune_torc' | 'rune_shamrock' | 'brick' | 'stone';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'ground' | 'ledge' | 'basalt' | 'moss_bridge';
}

export interface BlockDef {
  id: string;
  x: number;
  y: number;
  kind: BlockKind;
  used: boolean;
  bumpOffset: number;
  bumpVel: number;
  torcsLeft: number; // Allows multi-torc surprise blocks!
}

export interface TorcDef {
  id: string;
  x: number;
  y: number;
  collected: boolean;
  phase: number;
}

export interface EnemyDef {
  id: string;
  kind: 'boar' | 'boulder';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  minX: number;
  maxX: number;
  alive: boolean;
  squishTimer: number;
  angle: number;
}

export interface DecorDef {
  x: number;
  y: number;
  kind: 'standing_stone' | 'roundhouse' | 'bush' | 'sign_arrow' | 'oak_tree' | 'flowers';
}

export interface RiverGap {
  x: number;
  w: number;
}

export interface GoalBoxDef {
  x: number;
  y: number;
  size: number;
}

export type RoulettePrize = 'torc' | 'shamrock' | 'crown';

export interface LevelBlueprint {
  platforms: PlatformDef[];
  riverGaps: RiverGap[];
  blocks: BlockDef[];
  torcs: TorcDef[];
  enemies: EnemyDef[];
  decor: DecorDef[];
  goalBox: GoalBoxDef;
}

/** Build a fresh mutable copy of the Ancient Ireland finale course */
export function createLevelBlueprint(): LevelBlueprint {
  const platforms: PlatformDef[] = [
    // Section 1: Starting emerald meadow (safe warm-up!)
    { id: 'g1', x: 0, y: GROUND_Y, w: 620, h: 64, style: 'ground' },
    { id: 'l1', x: 260, y: 170, w: 80, h: 18, style: 'ledge' },

    // River Gap 1 (easy hop with basalt stepping stone)
    { id: 'b1', x: 662, y: 198, w: 48, h: 86, style: 'basalt' },

    // Section 2: Druid's Grove stones & first boar
    { id: 'g2', x: 750, y: GROUND_Y, w: 540, h: 64, style: 'ground' },
    { id: 'l2', x: 890, y: 168, w: 96, h: 18, style: 'ledge' },
    { id: 'l3', x: 1090, y: 150, w: 80, h: 18, style: 'moss_bridge' },

    // River Gap 2 (Giant's Causeway basalt steps!)
    { id: 'b2', x: 1326, y: 204, w: 40, h: 80, style: 'basalt' },
    { id: 'b3', x: 1398, y: 182, w: 44, h: 102, style: 'basalt' },
    { id: 'b4', x: 1474, y: 198, w: 42, h: 86, style: 'basalt' },

    // Section 3: Rolling boulder hillfort run
    { id: 'g3', x: 1550, y: GROUND_Y, w: 610, h: 64, style: 'ground' },
    { id: 'l4', x: 1680, y: 166, w: 112, h: 18, style: 'ledge' },
    { id: 'l5', x: 1875, y: 136, w: 88, h: 18, style: 'moss_bridge' },
    { id: 'l6', x: 2015, y: 170, w: 80, h: 18, style: 'ledge' },

    // River Gap 3 (wide but super forgiving with 2 broad stones)
    { id: 'b5', x: 2202, y: 194, w: 52, h: 90, style: 'basalt' },
    { id: 'b6', x: 2292, y: 178, w: 52, h: 106, style: 'basalt' },

    // Section 4: High King's Ridge sprint
    { id: 'g4', x: 2386, y: GROUND_Y, w: 600, h: 64, style: 'ground' },
    { id: 'l7', x: 2510, y: 168, w: 96, h: 18, style: 'ledge' },
    { id: 'l8', x: 2660, y: 140, w: 120, h: 18, style: 'moss_bridge' },
    { id: 'l9', x: 2828, y: 170, w: 84, h: 18, style: 'ledge' },

    // Final basalt stair hop over sparkle stream into Goal Meadow
    { id: 'b7', x: 3022, y: 196, w: 46, h: 88, style: 'basalt' },

    // Section 5: Grand Goal Roulette Meadow
    { id: 'g5', x: 3106, y: GROUND_Y, w: 580, h: 64, style: 'ground' },
    // Gentle basalt step pedestal near finish so jumping into the roulette feels majestic
    { id: 'p_end', x: 3260, y: 196, w: 36, h: 28, style: 'basalt' },
    { id: 'p_end2', x: 3296, y: 176, w: 36, h: 48, style: 'basalt' },
  ];

  const riverGaps: RiverGap[] = [
    { x: 620, w: 130 },
    { x: 1290, w: 260 },
    { x: 2160, w: 226 },
    { x: 2986, w: 120 },
  ];

  // Bumpable Rune "?" blocks & carved stone bricks (placed at comfy jump height ~58px above ground/ledges)
  const blocks: BlockDef[] = [
    // Opening welcoming blocks
    { id: 'rk1', x: 160, y: 158, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 1 },
    { id: 'br1', x: 192, y: 158, kind: 'brick', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 0 },
    { id: 'rk2', x: 208, y: 158, kind: 'rune_shamrock', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 1 },
    { id: 'rk3', x: 430, y: 158, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 3 },

    // Section 2
    { id: 'br2', x: 820, y: 160, kind: 'brick', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 0 },
    { id: 'rk4', x: 836, y: 160, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 1 },
    { id: 'rk5', x: 930, y: 108, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 2 },
    { id: 'rk6', x: 1020, y: 158, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 1 },
    { id: 'rk7', x: 1122, y: 92, kind: 'rune_shamrock', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 1 },

    // Section 3
    { id: 'rk8', x: 1612, y: 158, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 1 },
    { id: 'br3', x: 1712, y: 106, kind: 'brick', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 0 },
    { id: 'rk9', x: 1728, y: 106, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 2 },
    { id: 'br4', x: 1744, y: 106, kind: 'brick', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 0 },
    { id: 'rk10', x: 1912, y: 78, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 3 },

    // Section 4
    { id: 'rk11', x: 2450, y: 158, kind: 'rune_shamrock', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 1 },
    { id: 'rk12', x: 2550, y: 108, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 1 },
    { id: 'br5', x: 2692, y: 82, kind: 'brick', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 0 },
    { id: 'rk13', x: 2708, y: 82, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 3 },
    { id: 'br6', x: 2724, y: 82, kind: 'brick', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 0 },
    { id: 'rk14', x: 2862, y: 112, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 1 },

    // Goal meadow bonus
    { id: 'rk15', x: 3176, y: 158, kind: 'rune_torc', used: false, bumpOffset: 0, bumpVel: 0, torcsLeft: 2 },
  ];

  // Inviting arcs of collectible Golden Torcs guiding jumps across gaps and platforms
  const torcCoords: Array<[number, number]> = [
    // Intro row
    [120, 194],
    [282, 146],
    [304, 146],
    [326, 146],
    // Above first gap
    [650, 166],
    [686, 152],
    [722, 166],
    // Section 2
    [912, 144],
    [958, 144],
    [1108, 126],
    [1146, 126],
    [1220, 194],
    [1246, 194],
    // Giant's Causeway basalt hops
    [1346, 168],
    [1420, 142],
    [1495, 162],
    // Section 3
    [1700, 142],
    [1766, 142],
    [1894, 112],
    [1938, 112],
    [2040, 146],
    [2068, 146],
    // Gap 3 arc
    [2226, 156],
    [2318, 138],
    // Section 4
    [2530, 144],
    [2578, 144],
    [2680, 116],
    [2752, 116],
    [2850, 146],
    [2888, 146],
    // Final gap & victory stairs
    [3044, 158],
    [3276, 166],
    [3312, 146],
    [3362, 144],
  ];

  const torcs: TorcDef[] = torcCoords.map(([x, y], i) => ({
    id: `t${i}`,
    x,
    y,
    collected: false,
    phase: i * 0.45,
  }));

  // Slow, readable, stomp-able Iron Age enemies (Wild Boars & Rolling Boulders)
  const enemies: EnemyDef[] = [
    {
      id: 'e1',
      kind: 'boar',
      x: 505,
      y: GROUND_Y - 18,
      w: 24,
      h: 18,
      vx: -30,
      minX: 350,
      maxX: 590,
      alive: true,
      squishTimer: 0,
      angle: 0,
    },
    {
      id: 'e2',
      kind: 'boar',
      x: 980,
      y: GROUND_Y - 18,
      w: 24,
      h: 18,
      vx: -34,
      minX: 790,
      maxX: 1120,
      alive: true,
      squishTimer: 0,
      angle: 0,
    },
    {
      id: 'e3',
      kind: 'boulder',
      x: 1210,
      y: GROUND_Y - 20,
      w: 20,
      h: 20,
      vx: -46,
      minX: 980,
      maxX: 1265,
      alive: true,
      squishTimer: 0,
      angle: 0,
    },
    {
      id: 'e4',
      kind: 'boar',
      x: 1790,
      y: GROUND_Y - 18,
      w: 24,
      h: 18,
      vx: 32,
      minX: 1590,
      maxX: 1920,
      alive: true,
      squishTimer: 0,
      angle: 0,
    },
    {
      id: 'e5',
      kind: 'boulder',
      x: 2090,
      y: GROUND_Y - 20,
      w: 20,
      h: 20,
      vx: -50,
      minX: 1820,
      maxX: 2135,
      alive: true,
      squishTimer: 0,
      angle: 0,
    },
    {
      id: 'e6',
      kind: 'boar',
      x: 2590,
      y: GROUND_Y - 18,
      w: 24,
      h: 18,
      vx: -36,
      minX: 2420,
      maxX: 2740,
      alive: true,
      squishTimer: 0,
      angle: 0,
    },
    {
      id: 'e7',
      kind: 'boulder',
      x: 2910,
      y: GROUND_Y - 20,
      w: 20,
      h: 20,
      vx: -52,
      minX: 2630,
      maxX: 2960,
      alive: true,
      squishTimer: 0,
      angle: 0,
    },
    {
      id: 'e8',
      kind: 'boar',
      x: 2720,
      y: 140 - 18,
      w: 24,
      h: 18,
      vx: 26,
      minX: 2662,
      maxX: 2756,
      alive: true,
      squishTimer: 0,
      angle: 0,
    },
  ];

  const decor: DecorDef[] = [
    { x: 24, y: GROUND_Y, kind: 'roundhouse' },
    { x: 108, y: GROUND_Y, kind: 'sign_arrow' },
    { x: 212, y: GROUND_Y, kind: 'bush' },
    { x: 342, y: GROUND_Y, kind: 'flowers' },
    { x: 540, y: GROUND_Y, kind: 'standing_stone' },
    { x: 774, y: GROUND_Y, kind: 'oak_tree' },
    { x: 874, y: GROUND_Y, kind: 'flowers' },
    { x: 1044, y: GROUND_Y, kind: 'standing_stone' },
    { x: 1218, y: GROUND_Y, kind: 'bush' },
    { x: 1580, y: GROUND_Y, kind: 'sign_arrow' },
    { x: 1648, y: GROUND_Y, kind: 'oak_tree' },
    { x: 1844, y: GROUND_Y, kind: 'flowers' },
    { x: 1966, y: GROUND_Y, kind: 'standing_stone' },
    { x: 2426, y: GROUND_Y, kind: 'oak_tree' },
    { x: 2626, y: GROUND_Y, kind: 'bush' },
    { x: 2784, y: GROUND_Y, kind: 'standing_stone' },
    { x: 2948, y: GROUND_Y, kind: 'flowers' },
    { x: 3130, y: GROUND_Y, kind: 'sign_arrow' },
    { x: 3206, y: GROUND_Y, kind: 'oak_tree' },
    { x: 3538, y: GROUND_Y, kind: 'standing_stone' },
    { x: 3586, y: GROUND_Y, kind: 'roundhouse' },
  ];

  return {
    platforms,
    riverGaps,
    blocks,
    torcs,
    enemies,
    decor,
    // SMB3 Goal Roulette black-bordered spinning symbol box
    goalBox: {
      x: 3418,
      y: 128,
      size: 40,
    },
  };
}
