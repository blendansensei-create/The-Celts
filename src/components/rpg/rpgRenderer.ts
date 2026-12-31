import { drawNesGirlFrame, GirlFrameName, SPRITE_H, SPRITE_W } from '../celticGirlSprite';
import {
  LOCATION_INTERACTABLES,
  Rect,
  RPG_H,
  RPG_W,
  RpgInteractable,
  RpgLocationId,
  getRpgLocation,
} from './rpgData';
import {
  CollectibleItem,
  CompassBrazier,
  EmberGust,
  OtherworldGuardian,
  RollingRock,
  RoyalChampion,
  RuneSwitch,
  ThrownSpear,
  WildBoar,
  drawCarriedFlame,
  drawExtendedNpc,
  drawExtendedRpgRoom,
} from './rpgRendererExt';

export type {
  CollectibleItem,
  CompassBrazier,
  EmberGust,
  OtherworldGuardian,
  RollingRock,
  RoyalChampion,
  RuneSwitch,
  ThrownSpear,
  WildBoar,
};

export type FacingDir = 'up' | 'down' | 'left' | 'right';

export interface MirrorPedestal {
  id: number;
  x: number;
  y: number;
  dir: FacingDir;
  targetDir: FacingDir;
}

export interface Boulder {
  id: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number; // 0..1 flight progress
  duration: number;
  golden: boolean;
  landed: boolean;
  stayTimer: number;
  reflected: boolean;
  vx: number;
  vy: number;
  active: boolean;
}

export interface SliotarShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

export interface WindGust {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  pushX: number;
  pushY: number;
}

export interface PressurePlate {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  beaconX: number;
  beaconY: number;
  lit: boolean;
}

export interface PixelSmoke {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface RpgRenderState {
  locationId: RpgLocationId;
  time: number;
  player: {
    x: number;
    y: number;
    w: number;
    h: number;
    facing: FacingDir;
    moving: boolean;
    invuln: number;
    swingTimer: number;
    swingAngle: number;
  };
  walls: Rect[];
  nearbyPrompt: { x: number; y: number; text: string } | null;
  relicDrop: { x: number; y: number; spawned: boolean; collected: boolean };
  particles: PixelSmoke[];
  screenShake: number;

  // Location 4: Newgrange
  mirrors: MirrorPedestal[];
  beamPath: Array<{ x: number; y: number }>;
  altarLit: boolean;

  // Location 5: Giant's Causeway (Benandonner)
  causewayActive: boolean;
  ben: {
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    flashTimer: number;
    throwAnim: number;
    retreating: boolean;
    retreatY: number;
    defeated: boolean;
  };
  boulders: Boulder[];

  // Location 6: Navan Fort (Culann's Hound)
  navanActive: boolean;
  standingStones: Rect[];
  hound: {
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    state: 'idle' | 'stalk' | 'telegraph' | 'charge' | 'dizzy' | 'calm';
    stateTimer: number;
    chargeDx: number;
    chargeDy: number;
    telegraphTargetX: number;
    telegraphTargetY: number;
    flashTimer: number;
    facing: 1 | -1;
  };
  sliotar: SliotarShot | null;

  // Location 7: Dún Aonghasa
  plates: PressurePlate[];
  gusts: WindGust[];

  // Locations 1–3 & 10: Collectibles / Hearth / Altar
  collectibles: CollectibleItem[];
  hearthLit: boolean;

  // Location 8: Hill of Uisneach
  braziers: CompassBrazier[];
  nextBrazierIndex: number;
  carryingFlame: boolean;
  emberGusts: EmberGust[];

  // Location 9: Rathcroghan / Cave of the Cats
  rathcroghanActive: boolean;
  runeSwitches: RuneSwitch[];
  guardian: OtherworldGuardian;

  // Location 10: Grianán of Aileach
  boars: WildBoar[];

  // Location 11: Croagh Patrick
  rollingRocks: RollingRock[];
  croaghQuizDone: boolean;

  // Location 12: Rock of Cashel
  cashelActive: boolean;
  champion: RoyalChampion;
  spears: ThrownSpear[];
}

const px = (n: number) => Math.round(n);

export function renderRpgFrame(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (s.screenShake > 0) {
    const mag = 3 * (s.screenShake / 0.24);
    ctx.translate(
      Math.round((Math.random() - 0.5) * mag * 2),
      Math.round((Math.random() - 0.5) * mag * 2)
    );
  }

  if (s.locationId === 'newgrange') {
    drawNewgrangeRoom(ctx, s);
  } else if (s.locationId === 'causeway') {
    drawCausewayRoom(ctx, s);
  } else if (s.locationId === 'navan') {
    drawNavanRoom(ctx, s);
  } else if (s.locationId === 'dun') {
    drawDunRoom(ctx, s);
  } else {
    drawExtendedRpgRoom(ctx, s);
  }

  // Draw interactables (carved mossy stone tablets & pixel-art NPCs)
  for (const item of LOCATION_INTERACTABLES[s.locationId]) {
    if (item.kind === 'tablet') {
      drawStoneTablet(ctx, item, s.time);
    } else {
      drawNpc(ctx, item, s.time);
    }
  }

  // Relic drop when puzzle/boss is completed
  if (s.relicDrop.spawned && !s.relicDrop.collected) {
    drawRelicOrb(ctx, s.relicDrop.x, s.relicDrop.y, s.locationId, s.time);
  }

  // Player sprite + 8-bit staff/hurley swing arc
  drawPlayerAndSwing(ctx, s);

  // Foreground pixel particles & smoke puffs
  for (const pt of s.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.fillStyle = pt.color;
    ctx.fillRect(px(pt.x), px(pt.y), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // Floating contextual "A" prompt right above nearby interactable / golden boulder / sliotar
  if (s.nearbyPrompt) {
    drawActionPrompt(ctx, s.nearbyPrompt.x, s.nearbyPrompt.y, s.nearbyPrompt.text, s.time);
  }

  // Compact red retro Boss HP bar at top-center during boss fights
  if (s.locationId === 'causeway' && s.causewayActive && !s.ben.defeated) {
    drawBossHpBar(ctx, 'BENANDONNER', s.ben.hp, s.ben.maxHp);
  } else if (s.locationId === 'navan' && s.navanActive && s.hound.state !== 'calm') {
    drawBossHpBar(ctx, "CULANN'S HOUND", s.hound.hp, s.hound.maxHp);
  } else if (s.locationId === 'rathcroghan' && s.rathcroghanActive && !s.guardian.defeated) {
    drawBossHpBar(ctx, 'OTHERWORLD GUARDIAN', s.guardian.hp, s.guardian.maxHp);
  } else if (s.locationId === 'cashel' && s.cashelActive && s.champion.state !== 'bow') {
    drawBossHpBar(ctx, 'ROYAL CHAMPION', s.champion.hp, s.champion.maxHp);
  }

  // Retro corner minimap (top-right)
  drawMinimap(ctx, s);

  ctx.restore();
}

/* ========================================================================= */
/* LOCATION 4 — NEWGRANGE (Passage Tomb & Winter Solstice Light Puzzle)      */
/* ========================================================================= */
function drawNewgrangeRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Deep ancient earth tomb surround
  ctx.fillStyle = '#0e0d12';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  // Stone wall shell & cruciform inner chamber floor
  const floorRects: Rect[] = [
    { x: 188, y: 180, w: 104, h: 86 }, // South entrance corridor
    { x: 96, y: 82, w: 288, h: 112 }, // Wide cruciform main chamber (west/center/east alcoves)
    { x: 196, y: 38, w: 88, h: 52 }, // North inner altar alcove
  ];

  // Outer carved kerbstone border
  ctx.fillStyle = '#47433c';
  for (const r of floorRects) {
    ctx.fillRect(r.x - 10, r.y - 10, r.w + 20, r.h + 20);
  }
  ctx.fillStyle = '#6b655c';
  for (const r of floorRects) {
    ctx.fillRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12);
  }

  // Dark mossy flagstone chamber floor
  ctx.fillStyle = '#262324';
  for (const r of floorRects) {
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }

  // Subtle pixel flagstone grid & moss flecks
  ctx.fillStyle = '#312d2e';
  for (let y = 44; y < 260; y += 16) {
    for (let x = 100; x < 380; x += 20) {
      if (isInsideAny(x + 4, y + 4, floorRects)) {
        ctx.fillRect(x + 1, y + 1, 17, 13);
      }
    }
  }

  // Flickering wall torches lighting the dark corridor & chamber
  const torches = [
    [186, 200],
    [290, 200],
    [102, 86],
    [372, 86],
    [196, 46],
    [280, 46],
  ];
  for (let i = 0; i < torches.length; i++) {
    const [tx, ty] = torches[i];
    const flick = Math.floor(s.time * 9 + i * 2) % 2;
    ctx.fillStyle = 'rgba(248, 160, 40, 0.14)';
    ctx.fillRect(tx - 16, ty - 14, 34, 34);
    ctx.fillStyle = '#5c3c1e';
    ctx.fillRect(tx, ty + 2, 4, 8);
    ctx.fillStyle = '#f87818';
    ctx.fillRect(tx - 1, ty - 4 - flick, 6, 6 + flick);
    ctx.fillStyle = '#fff08c';
    ctx.fillRect(tx, ty - 2 - flick, 4, 4);
  }

  // Southern Roof-Box golden dawn emitter
  ctx.fillStyle = '#1c1918';
  ctx.fillRect(224, 256, 32, 14);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(232, 258, 16, 10);
  ctx.fillStyle = '#fff8c4';
  ctx.fillRect(236, 258, 8, 10);

  // Inner Cruciform Solstice Altar (north center)
  const ax = 224;
  const ay = 52;
  ctx.fillStyle = s.altarLit ? 'rgba(255, 224, 102, 0.34)' : 'rgba(255, 224, 102, 0.08)';
  ctx.fillRect(ax - 12, ay - 8, 56, 44);
  ctx.fillStyle = '#1d1b1a';
  ctx.fillRect(ax, ay, 32, 24);
  ctx.fillStyle = s.altarLit ? '#f8cc28' : '#7a756c';
  ctx.fillRect(ax + 2, ay + 2, 28, 20);
  ctx.fillStyle = s.altarLit ? '#fff9cc' : '#9c968b';
  ctx.fillRect(ax + 6, ay + 6, 20, 12);
  // Carved triple-spiral motif on altar
  ctx.fillStyle = s.altarLit ? '#d97a16' : '#4a453e';
  ctx.fillRect(ax + 10, ay + 10, 4, 4);
  ctx.fillRect(ax + 18, ay + 10, 4, 4);
  ctx.fillRect(ax + 14, ay + 8, 4, 4);

  // Live golden Winter Solstice sunbeam!
  if (s.beamPath.length >= 2) {
    const pulse = 0.72 + 0.2 * Math.sin(s.time * 8);
    for (let i = 0; i < s.beamPath.length - 1; i++) {
      const a = s.beamPath[i];
      const b = s.beamPath[i + 1];
      const minX = Math.min(a.x, b.x);
      const minY = Math.min(a.y, b.y);
      const w = Math.abs(b.x - a.x);
      const h = Math.abs(b.y - a.y);
      ctx.fillStyle = `rgba(248, 204, 40, ${(0.34 * pulse).toFixed(2)})`;
      if (w >= h) {
        ctx.fillRect(px(minX), px(minY - 6), px(w), 12);
        ctx.fillStyle = '#f8cc28';
        ctx.fillRect(px(minX), px(minY - 3), px(w), 6);
        ctx.fillStyle = '#fff9cc';
        ctx.fillRect(px(minX), px(minY - 1), px(w), 2);
      } else {
        ctx.fillRect(px(minX - 6), px(minY), 12, px(h));
        ctx.fillStyle = '#f8cc28';
        ctx.fillRect(px(minX - 3), px(minY), 6, px(h));
        ctx.fillStyle = '#fff9cc';
        ctx.fillRect(px(minX - 1), px(minY), 2, px(h));
      }
    }
  }

  // 3 Rotatable Stone Mirror Pedestals
  for (const m of s.mirrors) {
    const aligned = m.dir === m.targetDir;
    const x = px(m.x - 12);
    const y = px(m.y - 12);
    ctx.fillStyle = '#18161a';
    ctx.fillRect(x, y, 24, 24);
    ctx.fillStyle = aligned ? '#8a7a42' : '#6e6a63';
    ctx.fillRect(x + 2, y + 2, 20, 20);
    ctx.fillStyle = aligned ? '#f8cc28' : '#b2bec8';
    ctx.fillRect(x + 5, y + 5, 14, 14);
    ctx.fillStyle = '#202630';
    ctx.fillRect(x + 7, y + 7, 10, 10);

    // Crisp directional crystal arrow showing where this mirror sends the beam!
    ctx.fillStyle = aligned ? '#fff9cc' : '#8cd6ff';
    if (m.dir === 'left') {
      ctx.fillRect(x + 7, y + 11, 10, 2);
      ctx.fillRect(x + 9, y + 9, 2, 6);
      ctx.fillRect(x + 7, y + 10, 2, 4);
    } else if (m.dir === 'right') {
      ctx.fillRect(x + 7, y + 11, 10, 2);
      ctx.fillRect(x + 13, y + 9, 2, 6);
      ctx.fillRect(x + 15, y + 10, 2, 4);
    } else if (m.dir === 'up') {
      ctx.fillRect(x + 11, y + 7, 2, 10);
      ctx.fillRect(x + 9, y + 9, 6, 2);
      ctx.fillRect(x + 10, y + 7, 4, 2);
    } else {
      ctx.fillRect(x + 11, y + 7, 2, 10);
      ctx.fillRect(x + 9, y + 13, 6, 2);
      ctx.fillRect(x + 10, y + 15, 4, 2);
    }
  }
}

/* ========================================================================= */
/* LOCATION 5 — GIANT'S CAUSEWAY (Boss Battle: Benandonner)                  */
/* ========================================================================= */
function drawCausewayRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Crashing animated Atlantic Ocean backdrop
  ctx.fillStyle = '#145582';
  ctx.fillRect(0, 0, RPG_W, RPG_H);
  ctx.fillStyle = '#1e73a8';
  const waveShift = Math.round(s.time * 22) % 24;
  for (let y = 10; y < RPG_H; y += 22) {
    for (let x = -24; x < RPG_W + 24; x += 24) {
      ctx.fillRect(x + waveShift + ((y / 22) % 2) * 12, y, 12, 3);
      ctx.fillStyle = '#dff7ff';
      ctx.fillRect(x + waveShift + ((y / 22) % 2) * 12 + 2, y - 2, 6, 2);
      ctx.fillStyle = '#1e73a8';
    }
  }

  // Northern Scottish/Antrim basalt cliff where Benandonner stands
  ctx.fillStyle = '#2d3136';
  ctx.fillRect(76, 0, 328, 62);
  ctx.fillStyle = '#555b63';
  ctx.fillRect(80, 0, 320, 56);
  ctx.fillStyle = '#388a42';
  ctx.fillRect(80, 0, 320, 14);

  // Hexagonal grey pixel basalt column arena!
  const arenaX = 68;
  const arenaY = 82;
  const arenaW = 344;
  const arenaH = 180;
  ctx.fillStyle = '#22262b';
  ctx.fillRect(arenaX - 4, arenaY - 4, arenaW + 8, arenaH + 8);

  const hexW = 24;
  const hexH = 18;
  for (let row = 0; row < Math.ceil(arenaH / hexH); row++) {
    const offset = row % 2 === 0 ? 0 : 12;
    for (let col = -1; col < Math.ceil(arenaW / hexW) + 1; col++) {
      const hx = arenaX + col * hexW + offset;
      const hy = arenaY + row * hexH;
      if (hx + hexW < arenaX || hx > arenaX + arenaW || hy + hexH < arenaY || hy > arenaY + arenaH) {
        continue;
      }
      const shade = (row * 3 + col * 5) % 3;
      ctx.fillStyle = '#2d3138';
      ctx.fillRect(hx, hy, hexW, hexH);
      ctx.fillStyle = shade === 0 ? '#767d85' : shade === 1 ? '#646b73' : '#858d96';
      ctx.fillRect(hx + 2, hy + 2, hexW - 4, hexH - 4);
      ctx.fillStyle = '#a3acb5';
      ctx.fillRect(hx + 3, hy + 2, hexW - 8, 2);
    }
  }

  // Subtle dashed battle trigger line across southern causeway before boss activates
  if (!s.causewayActive && !s.ben.defeated) {
    ctx.fillStyle = '#f8cc28';
    for (let x = arenaX + 12; x < arenaX + arenaW - 12; x += 18) {
      ctx.fillRect(x, 190, 10, 2);
    }
  }

  // Draw Benandonner on the northern cliff!
  if (!s.ben.defeated || s.ben.retreating) {
    drawBenandonner(ctx, s.ben, s.time);
  }

  // Draw incoming & reflected boulders with crisp ground landing-shadow telegraphs!
  for (const b of s.boulders) {
    if (!b.active) continue;
    // Telegraph dark shadow circle on the basalt floor
    if (!b.reflected) {
      const shadowScale = b.landed ? 1 : 0.45 + 0.55 * b.t;
      const sw = px(20 * shadowScale);
      const sh = px(10 * shadowScale);
      ctx.fillStyle = b.golden ? 'rgba(248, 204, 40, 0.42)' : 'rgba(12, 16, 22, 0.52)';
      ctx.fillRect(px(b.targetX - sw / 2), px(b.targetY - sh / 2), sw, sh);
      if (b.golden && !b.landed) {
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(px(b.targetX - 3), px(b.targetY - 1), 6, 2);
      }
    }

    // Parabolic visual height while flying
    const arcLift = b.landed || b.reflected ? 0 : Math.sin(b.t * Math.PI) * 56;
    const bx = px(b.x);
    const by = px(b.y - arcLift);

    if (b.golden) {
      // Sparkling golden boulder!
      const glow = Math.floor(s.time * 10) % 2 === 0 ? 3 : 5;
      ctx.fillStyle = 'rgba(255, 224, 92, 0.35)';
      ctx.fillRect(bx - 10 - glow, by - 10 - glow, 20 + glow * 2, 20 + glow * 2);
      ctx.fillStyle = '#5c3804';
      ctx.fillRect(bx - 9, by - 7, 18, 14);
      ctx.fillRect(bx - 7, by - 9, 14, 18);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(bx - 7, by - 6, 14, 12);
      ctx.fillRect(bx - 6, by - 7, 12, 14);
      ctx.fillStyle = '#fff9cc';
      ctx.fillRect(bx - 5, by - 5, 6, 5);
    } else {
      // Heavy grey basalt boulder
      ctx.fillStyle = '#1b1f24';
      ctx.fillRect(bx - 9, by - 7, 18, 14);
      ctx.fillRect(bx - 7, by - 9, 14, 18);
      ctx.fillStyle = '#6f7780';
      ctx.fillRect(bx - 7, by - 6, 14, 12);
      ctx.fillRect(bx - 6, by - 7, 12, 14);
      ctx.fillStyle = '#9ea6b0';
      ctx.fillRect(bx - 5, by - 5, 5, 4);
    }
  }
}

function drawBenandonner(
  ctx: CanvasRenderingContext2D,
  ben: RpgRenderState['ben'],
  time: number
) {
  const x = px(ben.x);
  const y = px(ben.retreating ? ben.retreatY : ben.y);
  const scale = ben.retreating ? Math.max(0.45, 1 - (ben.y - ben.retreatY) / 45) : 1;
  const flash = ben.flashTimer > 0 && Math.floor(ben.flashTimer * 18) % 2 === 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Giant Scottish Warrior pixel sprite (friendly retro cartoon proportions)
  const bob = Math.floor(time * 5) % 2;
  const armLift = ben.throwAnim > 0 ? -10 : 0;

  // Boots
  ctx.fillStyle = flash ? '#ffffff' : '#3a2210';
  ctx.fillRect(-14, 14, 10, 6);
  ctx.fillRect(4, 14, 10, 6);
  // Broad tartan tunic torso
  ctx.fillStyle = flash ? '#ffffff' : '#181410';
  ctx.fillRect(-18, -8 + bob, 36, 24);
  ctx.fillStyle = flash ? '#fff9cc' : '#8c281c';
  ctx.fillRect(-16, -6 + bob, 32, 20);
  ctx.fillStyle = flash ? '#ffffff' : '#1d6e35';
  ctx.fillRect(-16, 0 + bob, 32, 4);
  ctx.fillRect(-4, -6 + bob, 8, 20);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(-5, 8 + bob, 10, 4);
  // Arms
  ctx.fillStyle = flash ? '#ffffff' : '#fcd8a8';
  ctx.fillRect(-24, -4 + bob + armLift, 8, 12);
  ctx.fillRect(16, -4 + bob + armLift, 8, 12);
  // Head & huge fiery ginger beard
  ctx.fillStyle = flash ? '#ffffff' : '#181410';
  ctx.fillRect(-12, -24 + bob, 24, 18);
  ctx.fillStyle = flash ? '#fff9cc' : '#fcd8a8';
  ctx.fillRect(-10, -22 + bob, 20, 10);
  // Iron helmet with tiny cartoon horns
  ctx.fillStyle = flash ? '#ffffff' : '#7b838c';
  ctx.fillRect(-12, -26 + bob, 24, 7);
  ctx.fillStyle = '#fff5d6';
  ctx.fillRect(-17, -28 + bob, 5, 4);
  ctx.fillRect(12, -28 + bob, 5, 4);
  // Fierce retro eyes
  ctx.fillStyle = '#12100e';
  ctx.fillRect(-6, -18 + bob, 3, 3);
  ctx.fillRect(3, -18 + bob, 3, 3);
  // Big ginger beard
  ctx.fillStyle = flash ? '#ffffff' : '#c94312';
  ctx.fillRect(-12, -13 + bob, 24, 11);
  ctx.fillStyle = flash ? '#fff9cc' : '#f07428';
  ctx.fillRect(-8, -12 + bob, 16, 6);

  ctx.restore();
}

/* ========================================================================= */
/* LOCATION 6 — NAVAN FORT / EMAIN MACHA (Boss Battle: Culann's Hound)       */
/* ========================================================================= */
function drawNavanRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Outer lush Ulster hill grass
  ctx.fillStyle = '#25612c';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  // Earthen ringfort embankment & timber palisade walls
  ctx.fillStyle = '#4e351c';
  ctx.fillRect(36, 22, 408, 228);
  ctx.fillStyle = '#38873c';
  ctx.fillRect(46, 32, 388, 208);

  // Subtle earthen grass turf texture flecks
  ctx.fillStyle = '#48a148';
  for (let y = 44; y < 230; y += 26) {
    for (let x = 60; x < 420; x += 36) {
      ctx.fillRect(x + ((y / 26) % 2) * 14, y, 8, 2);
      ctx.fillRect(x + ((y / 26) % 2) * 14 + 2, y - 2, 4, 2);
    }
  }

  // Inner royal earthen ring boundary (separating southern Bard yard from battle ring)
  ctx.fillStyle = '#6e4c2a';
  ctx.fillRect(46, 186, 160, 10);
  ctx.fillRect(274, 186, 160, 10);
  // Palisade post tops
  for (let x = 44; x <= 432; x += 16) {
    ctx.fillStyle = '#3b2410';
    ctx.fillRect(x, 22, 10, 12);
    ctx.fillStyle = '#8c5c2f';
    ctx.fillRect(x + 2, 24, 6, 8);
  }
  if (s.navanActive && s.hound.state !== 'calm') {
    // Glowing golden rune gate bars during boss fight
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(206, 188, 68, 4);
  }

  // 4 Sturdy Carved Standing Stones inside the ring (bonk targets!)
  for (const st of s.standingStones) {
    ctx.fillStyle = '#1f2326';
    ctx.fillRect(st.x, st.y, st.w, st.h);
    ctx.fillStyle = '#7b8287';
    ctx.fillRect(st.x + 2, st.y + 2, st.w - 4, st.h - 4);
    ctx.fillStyle = '#a4acb2';
    ctx.fillRect(st.x + 3, st.y + 2, st.w - 8, 4);
    // Tiny Ogham gold marks
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(st.x + 8, st.y + 8, 6, 2);
    ctx.fillRect(st.x + 10, st.y + 13, 5, 2);
  }

  // Telegraphed red floor flash lane before Culann's Hound charges!
  if (s.hound.state === 'telegraph') {
    const blink = Math.floor(s.time * 16) % 2 === 0;
    if (blink) {
      ctx.save();
      ctx.strokeStyle = 'rgba(240, 62, 48, 0.85)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(s.hound.x, s.hound.y);
      ctx.lineTo(s.hound.telegraphTargetX, s.hound.telegraphTargetY);
      ctx.stroke();
      ctx.strokeStyle = '#ffd4c2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.hound.x, s.hound.y);
      ctx.lineTo(s.hound.telegraphTargetX, s.hound.telegraphTargetY);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Draw Culann's Hound!
  drawCulannsHound(ctx, s.hound, s.time);

  // Glowing sliotar ready to bat whenever hound is dizzy!
  if (s.hound.state === 'dizzy' && (!s.sliotar || !s.sliotar.active)) {
    const sx = px(s.player.x + s.player.w / 2 + (s.player.facing === 'left' ? -14 : 14));
    const sy = px(s.player.y + s.player.h - 4 + Math.sin(s.time * 10) * 2);
    ctx.fillStyle = 'rgba(255, 232, 112, 0.45)';
    ctx.fillRect(sx - 6, sy - 6, 12, 12);
    ctx.fillStyle = '#fcfcfc';
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
  }

  // Active batted sliotar flying straight into the dizzy hound!
  if (s.sliotar && s.sliotar.active) {
    const sx = px(s.sliotar.x);
    const sy = px(s.sliotar.y);
    ctx.fillStyle = 'rgba(255, 232, 112, 0.55)';
    ctx.fillRect(sx - 7, sy - 7, 14, 14);
    ctx.fillStyle = '#fcfcfc';
    ctx.fillRect(sx - 4, sy - 4, 8, 8);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
  }
}

function drawCulannsHound(
  ctx: CanvasRenderingContext2D,
  hound: RpgRenderState['hound'],
  time: number
) {
  const x = px(hound.x);
  const y = px(hound.y);
  const flash = hound.flashTimer > 0 && Math.floor(hound.flashTimer * 18) % 2 === 0;
  const calm = hound.state === 'calm';
  const dizzy = hound.state === 'dizzy';
  const stride = hound.state === 'charge' ? Math.floor(time * 18) % 2 : Math.floor(time * 6) % 2;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(hound.facing, 1);

  // Soft shadow
  ctx.fillStyle = 'rgba(10, 18, 12, 0.45)';
  ctx.fillRect(-18, 10, 36, 6);

  // Tail (wags happily when calm!)
  const wag = calm ? (Math.floor(time * 12) % 2 === 0 ? -4 : 3) : 0;
  ctx.fillStyle = flash ? '#ffffff' : calm ? '#525761' : '#262430';
  ctx.fillRect(-22, -6 + wag, 7, 4);

  // Legs
  ctx.fillStyle = flash ? '#ffffff' : '#181620';
  if (calm) {
    // Sitting calmly
    ctx.fillRect(-12, 4, 8, 10);
    ctx.fillRect(6, 4, 6, 10);
  } else {
    ctx.fillRect(-14 + stride * 3, 6, 6, 8);
    ctx.fillRect(-4 - stride * 2, 6, 6, 8);
    ctx.fillRect(6 + stride * 2, 6, 6, 8);
  }

  // Giant shadowy wolfhound torso
  ctx.fillStyle = flash ? '#ffffff' : '#14121c';
  ctx.fillRect(-17, -10, 32, 18);
  ctx.fillStyle = flash ? '#fff9cc' : calm ? '#5c6370' : '#2c2938';
  ctx.fillRect(-15, -8, 28, 14);
  // Shaggy ridge fur
  ctx.fillStyle = flash ? '#ffffff' : calm ? '#7c8594' : '#403c52';
  ctx.fillRect(-13, -10, 22, 4);

  // Head & pointed hound ears
  ctx.fillStyle = flash ? '#ffffff' : '#14121c';
  ctx.fillRect(8, -16, 16, 14);
  ctx.fillRect(10, -21, 4, 6);
  ctx.fillRect(16, -21, 4, 6);
  ctx.fillStyle = flash ? '#fff9cc' : calm ? '#697180' : '#353145';
  ctx.fillRect(10, -14, 12, 10);
  // Snout
  ctx.fillRect(20, -10, 6, 6);

  // Eyes: bright crimson when fierce, swirly yellow when dizzy, friendly white-dark when calm!
  if (calm) {
    ctx.fillStyle = '#fcfcfc';
    ctx.fillRect(15, -12, 3, 3);
    ctx.fillStyle = '#12100e';
    ctx.fillRect(16, -11, 2, 2);
    // Happy pink tongue
    ctx.fillStyle = '#ff8fa3';
    ctx.fillRect(22, -4, 3, 3);
  } else if (dizzy) {
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(15, -12, 3, 3);
  } else {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(15, -12, 4, 3);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(16, -11, 2, 1);
  }

  ctx.restore();

  // Spinning yellow dizzy stars overhead!
  if (dizzy) {
    for (let i = 0; i < 3; i++) {
      const ang = time * 6 + (i * Math.PI * 2) / 3;
      const sx = px(x + Math.cos(ang) * 14);
      const sy = px(y - 24 + Math.sin(ang) * 4);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    }
  }

  // Happy floating pixel hearts when calmed!
  if (calm) {
    const lift = (time * 18) % 18;
    ctx.fillStyle = '#ff6b8b';
    ctx.fillRect(x - 6, px(y - 24 - lift), 4, 3);
    ctx.fillRect(x - 5, px(y - 21 - lift), 2, 2);
    ctx.fillRect(x + 6, px(y - 30 - ((lift + 9) % 18)), 4, 3);
  }
}

/* ========================================================================= */
/* LOCATION 7 — DÚN AONGHASA (Clifftop Ringfort Maze & Warning Beacons)      */
/* ========================================================================= */
function drawDunRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Crashing Atlantic waves along the sheer western & southern Aran cliff drop
  ctx.fillStyle = '#104973';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  const waveOff = Math.round(s.time * 24) % 24;
  for (let y = 12; y < RPG_H; y += 20) {
    for (let x = -24; x < RPG_W + 24; x += 24) {
      ctx.fillStyle = '#257fb3';
      ctx.fillRect(x + waveOff, y, 12, 3);
      ctx.fillStyle = '#dff7ff';
      ctx.fillRect(x + waveOff + 2, y - 2, 6, 2);
    }
  }

  // Dramatic Aran limestone clifftop plateau
  ctx.fillStyle = '#43484d';
  ctx.fillRect(28, 18, 434, 224);
  ctx.fillStyle = '#737a80';
  ctx.fillRect(34, 24, 422, 212);
  // Grassy inner dry-stone courtyard turf
  ctx.fillStyle = '#4f8c45';
  ctx.fillRect(42, 32, 406, 196);

  // Subtle limestone flagstone paths
  ctx.fillStyle = '#8b9299';
  for (let y = 40; y < 220; y += 28) {
    for (let x = 54; x < 436; x += 34) {
      ctx.fillRect(x, y, 14, 8);
    }
  }

  // Outer dry-stone fort rim walls & jagged chevaux-de-frise maze pillars
  for (const w of s.walls) {
    ctx.fillStyle = '#262a2e';
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#848b92';
    ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 4));
    ctx.fillStyle = '#b4bcc4';
    ctx.fillRect(w.x + 3, w.y + 2, Math.max(0, w.w - 6), 3);
    // Jagged chevaux-de-frise spike notches on interior maze barriers
    if (w.w <= 120 && w.h <= 120 && w.x > 40 && w.y > 30) {
      for (let sx = w.x + 4; sx < w.x + w.w - 6; sx += 12) {
        ctx.fillStyle = '#d4dce3';
        ctx.fillRect(sx, w.y - 2, 4, 4);
      }
    }
  }

  // 3 Pressure Plates & Coastal Warning Beacons
  for (const pl of s.plates) {
    // Stone floor pressure plate
    ctx.fillStyle = '#22262b';
    ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
    ctx.fillStyle = pl.lit ? '#f8cc28' : '#96a0a8';
    ctx.fillRect(pl.x + 2, pl.y + 2, pl.w - 4, pl.h - 4);
    ctx.fillStyle = pl.lit ? '#fff9cc' : '#4a5259';
    ctx.fillRect(pl.x + 6, pl.y + 6, pl.w - 12, pl.h - 12);

    // Coastal warning beacon brazier perched along the cliff edge!
    const bx = pl.beaconX;
    const by = pl.beaconY;
    ctx.fillStyle = '#22262b';
    ctx.fillRect(bx - 8, by - 6, 16, 12);
    ctx.fillStyle = '#6c7278';
    ctx.fillRect(bx - 6, by - 4, 12, 8);
    if (pl.lit) {
      const f = Math.floor(s.time * 10 + pl.id) % 2;
      ctx.fillStyle = 'rgba(255, 168, 48, 0.35)';
      ctx.fillRect(bx - 14, by - 16, 28, 24);
      ctx.fillStyle = '#f86818';
      ctx.fillRect(bx - 5, by - 12 - f, 10, 10 + f);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(bx - 3, by - 10 - f, 6, 8);
      ctx.fillStyle = '#fff9cc';
      ctx.fillRect(bx - 1, by - 7, 2, 4);
    }
  }

  // Slow-moving swirling Atlantic wind gusts!
  for (const g of s.gusts) {
    const gx = px(g.x);
    const gy = px(g.y);
    ctx.fillStyle = 'rgba(186, 242, 255, 0.28)';
    ctx.fillRect(gx, gy, g.w, g.h);
    // Crisp animated swirling white wind ribbons
    const rib = Math.round(s.time * 40) % 12;
    ctx.fillStyle = '#e8fbff';
    ctx.fillRect(gx + 3, gy + 5, g.w - 6, 2);
    ctx.fillRect(gx + 5 + (rib % 4), gy + Math.floor(g.h / 2), g.w - 10, 2);
    ctx.fillRect(gx + 3, gy + g.h - 7, g.w - 8, 2);
  }
}

/* ========================================================================= */
/* SHARED PIXEL SPRITES: TABLETS, NPCS, PLAYER + STAFF SWING, HUD, MINIMAP   */
/* ========================================================================= */
function drawStoneTablet(ctx: CanvasRenderingContext2D, item: RpgInteractable, time: number) {
  const x = px(item.x);
  const y = px(item.y);
  ctx.fillStyle = '#181a1c';
  ctx.fillRect(x, y, item.w, item.h);
  ctx.fillStyle = '#7c8280';
  ctx.fillRect(x + 2, y + 2, item.w - 4, item.h - 4);
  ctx.fillStyle = '#a4aba8';
  ctx.fillRect(x + 3, y + 2, item.w - 6, 3);
  // Mossy top tuft
  ctx.fillStyle = '#38913d';
  ctx.fillRect(x + 2, y + 1, 8, 3);
  // Glowing golden carved Ogham lines
  const gleam = Math.sin(time * 3.5 + x) > 0 ? '#ffe87c' : '#c9982c';
  ctx.fillStyle = gleam;
  ctx.fillRect(x + 5, y + 7, 8, 2);
  ctx.fillRect(x + 4, y + 11, 10, 2);
  ctx.fillRect(x + 6, y + 15, 6, 2);
}

function drawNpc(ctx: CanvasRenderingContext2D, item: RpgInteractable, time: number) {
  if (item.kind !== 'bard' && item.kind !== 'watchman') {
    drawExtendedNpc(ctx, item, time);
    return;
  }

  const x = px(item.x);
  const y = px(item.y);
  const bob = Math.floor(time * 2.5) % 2;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(x + 2, y + item.h - 3, item.w - 4, 4);

  if (item.kind === 'bard') {
    // Pixel-art Bard Fergus with golden Celtic harp
    ctx.fillStyle = '#12100e';
    ctx.fillRect(x + 4, y + 2 + bob, 12, 18);
    // Cloak & cream tunic
    ctx.fillStyle = '#1d6b38';
    ctx.fillRect(x + 5, y + 10 + bob, 10, 9);
    ctx.fillStyle = '#f2e3bd';
    ctx.fillRect(x + 8, y + 11 + bob, 4, 8);
    // Head & silver-brown hair
    ctx.fillStyle = '#fcd8a8';
    ctx.fillRect(x + 6, y + 4 + bob, 8, 6);
    ctx.fillStyle = '#8c5e2a';
    ctx.fillRect(x + 5, y + 2 + bob, 10, 3);
    // Eyes
    ctx.fillStyle = '#12100e';
    ctx.fillRect(x + 7, y + 6 + bob, 2, 2);
    ctx.fillRect(x + 11, y + 6 + bob, 2, 2);
    // Tiny gleaming golden harp held at side!
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(x + 16, y + 9 + bob, 4, 7);
    ctx.fillStyle = '#fff9cc';
    ctx.fillRect(x + 17, y + 10 + bob, 2, 4);
  } else {
    // Cliff Watchman Bran with sea cloak & bronze helm
    ctx.fillStyle = '#12100e';
    ctx.fillRect(x + 4, y + 2 + bob, 12, 18);
    ctx.fillStyle = '#1d4d6b';
    ctx.fillRect(x + 5, y + 10 + bob, 10, 9);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(x + 9, y + 10 + bob, 2, 2);
    ctx.fillStyle = '#fcd8a8';
    ctx.fillRect(x + 6, y + 5 + bob, 8, 5);
    // Bronze lookout cap
    ctx.fillStyle = '#b57c24';
    ctx.fillRect(x + 5, y + 2 + bob, 10, 4);
    ctx.fillStyle = '#12100e';
    ctx.fillRect(x + 7, y + 6 + bob, 2, 2);
    ctx.fillRect(x + 11, y + 6 + bob, 2, 2);
    // Wooden lookout spear
    ctx.fillStyle = '#7a4f24';
    ctx.fillRect(x + 17, y + 1 + bob, 2, 19);
    ctx.fillStyle = '#cbd4dc';
    ctx.fillRect(x + 16, y - 1 + bob, 4, 3);
  }
}

function drawRelicOrb(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  locationId: RpgLocationId,
  time: number
) {
  const bob = Math.sin(time * 5) * 2.5;
  const x = px(cx);
  const y = px(cy + bob);
  const pulse = Math.floor(time * 8) % 2 === 0 ? 12 : 15;

  ctx.fillStyle = 'rgba(255, 228, 108, 0.36)';
  ctx.fillRect(x - pulse, y - pulse, pulse * 2, pulse * 2);

  const mainColor = getRpgLocation(locationId).relicAccent;

  ctx.fillStyle = '#12100e';
  ctx.fillRect(x - 8, y - 8, 16, 16);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(x - 7, y - 7, 14, 14);
  ctx.fillStyle = mainColor;
  ctx.fillRect(x - 5, y - 5, 10, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 3, y - 3, 4, 4);
}

function drawPlayerAndSwing(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const p = s.player;
  if (p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0) {
    return;
  }

  const centerX = p.x + p.w / 2;
  const footY = p.y + p.h;
  const scale = 1.0;
  const drawX = px(centerX - (SPRITE_W * scale) / 2);
  const drawY = px(footY - SPRITE_H * scale);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.fillRect(px(centerX - 7), px(footY - 2), 14, 4);

  let frame: GirlFrameName = 'idle0';
  if (p.moving) {
    const idx = Math.floor(s.time * 11) % 3;
    frame = idx === 0 ? 'run0' : idx === 1 ? 'run1' : 'run2';
  } else {
    frame = Math.floor(s.time * 2.8) % 2 === 0 ? 'idle0' : 'idle1';
  }

  const spriteFace: 1 | -1 = p.facing === 'left' ? -1 : 1;
  drawNesGirlFrame(ctx, frame, drawX, drawY, scale, spriteFace);

  // Glowing carried Bealtaine flame above hero's head at Hill of Uisneach!
  if (s.carryingFlame && s.locationId === 'uisneach') {
    drawCarriedFlame(ctx, centerX, drawY - 4, s.time);
  }

  // Crisp 8-bit Celtic staff / hurley swing arc!
  if (p.swingTimer > 0) {
    const progress = 1 - p.swingTimer / 0.22;
    const baseAng = p.swingAngle;
    const sweepStart = baseAng - 1.1;
    const sweepNow = sweepStart + progress * 2.2;

    // Bright pixel swipe arc trail
    for (let i = 0; i < 6; i++) {
      const a = sweepNow - i * 0.2;
      const rx = px(centerX + Math.cos(a) * 20);
      const ry = px(p.y + p.h / 2 + Math.sin(a) * 20);
      ctx.fillStyle = i < 2 ? '#ffffff' : i < 4 ? '#f8cc28' : '#7dff8e';
      ctx.fillRect(rx - 2, ry - 2, i < 2 ? 5 : 4, i < 2 ? 5 : 4);
    }

    // Pixel wooden Celtic staff / hurley blade!
    for (let d = 6; d <= 22; d += 3) {
      const sx = px(centerX + Math.cos(sweepNow) * d);
      const sy = px(p.y + p.h / 2 + Math.sin(sweepNow) * d);
      ctx.fillStyle = d >= 18 ? '#f8cc28' : '#b87638';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }
  }
}

function drawActionPrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  time: number
) {
  const bob = Math.floor(Math.sin(time * 7) * 2);
  const w = Math.max(44, text.length * 6 + 10);
  const bx = px(Math.max(8, Math.min(RPG_W - w - 8, x - w / 2)));
  const by = px(Math.max(8, y - 22 + bob));

  ctx.fillStyle = '#000000';
  ctx.fillRect(bx, by, w, 14);
  ctx.strokeStyle = '#f8cc28';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 13);

  ctx.fillStyle = '#fff5b8';
  ctx.font = 'bold 8px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2, by + 7.5);
}

function drawBossHpBar(
  ctx: CanvasRenderingContext2D,
  name: string,
  hp: number,
  maxHp: number
) {
  const barW = 148;
  const barH = 22;
  const x = px((RPG_W - barW) / 2);
  const y = 6;

  ctx.fillStyle = '#000000';
  ctx.fillRect(x, y, barW, barH);
  ctx.strokeStyle = '#fcfcfc';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, barW - 2, barH - 2);

  ctx.fillStyle = '#fcfcfc';
  ctx.font = 'bold 8px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(name, x + barW / 2, y + 3);

  const segGap = 3;
  const totalInner = barW - 14;
  const segW = Math.floor((totalInner - segGap * (maxHp - 1)) / maxHp);
  for (let i = 0; i < maxHp; i++) {
    const sx = x + 7 + i * (segW + segGap);
    ctx.fillStyle = i < hp ? '#e83428' : '#3a1b1b';
    ctx.fillRect(sx, y + 13, segW, 5);
    if (i < hp) {
      ctx.fillStyle = '#ff8c7a';
      ctx.fillRect(sx, y + 13, segW, 2);
    }
  }
}

function drawMinimap(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const mw = 64;
  const mh = 38;
  const mx = RPG_W - mw - 8;
  const my = 6;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#fcfcfc';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);

  const sx = mw / RPG_W;
  const sy = mh / RPG_H;

  // Room tint
  ctx.fillStyle = '#1b3828';
  ctx.fillRect(mx + 3, my + 3, mw - 6, mh - 6);

  // NPCs / Tablets in cyan
  ctx.fillStyle = '#5ec4e8';
  for (const item of LOCATION_INTERACTABLES[s.locationId]) {
    ctx.fillRect(mx + px(item.x * sx), my + px(item.y * sy), 2, 2);
  }

  // Objectives in gold
  ctx.fillStyle = '#f8cc28';
  if (s.locationId === 'newgrange') {
    for (const m of s.mirrors) {
      ctx.fillRect(mx + px(m.x * sx), my + px(m.y * sy), 2, 2);
    }
  } else if (s.locationId === 'dun') {
    for (const pl of s.plates) {
      ctx.fillStyle = pl.lit ? '#7dff8e' : '#f8cc28';
      ctx.fillRect(mx + px(pl.x * sx), my + px(pl.y * sy), 3, 3);
    }
  } else if (s.locationId === 'uisneach') {
    for (const b of s.braziers) {
      ctx.fillStyle = b.lit ? '#7dff8e' : '#ff8a2b';
      ctx.fillRect(mx + px(b.x * sx), my + px(b.y * sy), 3, 3);
    }
  } else if (s.locationId === 'rathcroghan') {
    for (const r of s.runeSwitches) {
      ctx.fillStyle = r.lit ? '#f8cc28' : '#80e5ff';
      ctx.fillRect(mx + px(r.x * sx), my + px(r.y * sy), 3, 3);
    }
  } else if (s.collectibles.length > 0) {
    for (const c of s.collectibles) {
      if (c.collected) continue;
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(mx + px(c.x * sx), my + px(c.y * sy), 3, 3);
    }
  }

  // Boss red dot
  if (s.locationId === 'causeway' && !s.ben.defeated) {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(mx + px(s.ben.x * sx) - 1, my + px(s.ben.y * sy) - 1, 4, 4);
  } else if (s.locationId === 'navan' && s.hound.state !== 'calm') {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(mx + px(s.hound.x * sx) - 1, my + px(s.hound.y * sy) - 1, 4, 4);
  } else if (s.locationId === 'rathcroghan' && !s.guardian.defeated) {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(mx + px(s.guardian.x * sx) - 1, my + px(s.guardian.y * sy) - 1, 4, 4);
  } else if (s.locationId === 'cashel' && s.champion.state !== 'bow') {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(mx + px(s.champion.x * sx) - 1, my + px(s.champion.y * sy) - 1, 4, 4);
  }

  // Player white dot
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(
    mx + px((s.player.x + s.player.w / 2) * sx) - 1,
    my + px((s.player.y + s.player.h / 2) * sy) - 1,
    3,
    3
  );
}

function isInsideAny(x: number, y: number, rects: Rect[]) {
  for (const r of rects) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true;
  }
  return false;
}
