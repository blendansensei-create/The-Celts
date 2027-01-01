import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RpgDialogue } from '../rpg/rpgData';
import {
  createRathcroghanTextures,
  RathcroghanTextureLibrary,
} from './rathcroghanTextures';
import { createBriefingVisual3D } from '../../utils/threeBriefingBeacon';

export interface RathcroghanFocusedTarget {
  kind: 'tablet' | 'brazier' | 'boss' | 'relic';
  id: string;
  label: string;
  buttonText: string;
  dialogue?: RpgDialogue;
  brazierIndex?: 0 | 1 | 2;
  bossShielded?: boolean;
}

export interface StaffStrikeResult {
  outcome: 'hit' | 'defeated' | 'blocked' | 'miss';
  remainingHp: number;
  enragedPhase: boolean;
}

export interface BrazierLightResult {
  newlyLit: boolean;
  allLit: boolean;
  litCount: number;
}

export interface RathcroghanStepEvents {
  playerHit: boolean;
  shieldRestored: boolean;
  orbFired: boolean;
}

interface ColliderCircle {
  x: number;
  z: number;
  r: number;
}

interface SpectralOrb {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
}

interface SmokeParticle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface Rathcroghan3DWorld {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  player: {
    x: number;
    z: number;
    yaw: number;
    pitch: number;
    bobPhase: number;
  };
  bossHp: number;
  bossMaxHp: number;
  shieldDownTimeLeft: number;
  braziersLit: [boolean, boolean, boolean];
  bossDefeated: boolean;
  relicCollected: boolean;
  playerInCavern: boolean;
  resolveCollision: (x: number, z: number) => { x: number; z: number };
  getFocusedTarget: () => RathcroghanFocusedTarget | null;
  lightBrazier: (index: 0 | 1 | 2) => BrazierLightResult;
  attemptStaffStrike: () => StaffStrikeResult;
  collectRelic: () => boolean;
  setBriefingUnlocked: (unlocked: boolean) => void;
  resetCavern: () => void;
  update: (
    dt: number,
    elapsed: number,
    isMoving: boolean,
    playerInvuln: boolean,
    paused: boolean
  ) => RathcroghanStepEvents;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export interface Rathcroghan3DOptions {
  bossMaxHp?: number;
  hazardSpeedMult?: number;
}

const EYE_HEIGHT = 1.62;
const PLAYER_RADIUS = 0.35;
const CAVERN_CZ = -4.2;
const CAVERN_R = 11.4;
const TUNNEL_HALF_W = 2.15;
const SHIELD_DOWN_DURATION = 8.0;
const DEFAULT_BOSS_MAX_HP = 6;

const TABLET_DIALOGUES: Record<'medb' | 'samhain', RpgDialogue> = {
  medb: {
    kind: 'tablet',
    speaker: 'OGHAM TABLET I · QUEEN MEDB',
    lines: [
      'RATHCROGHAN (CRUACHAN) WAS THE ANCIENT ROYAL SEAT OF QUEEN MEDB OF CONNACHT, ONE OF THE MIGHTIEST RULERS IN CELTIC LEGEND.',
      'FROM THESE VERY HILLS BEGAN THE TÁIN BÓ CÚAILNGE — THE GREAT CATTLE RAID OF COOLEY — WHERE HEROES CLASHED FOR THE BROWN BULL OF COOLEY!',
    ],
  },
  samhain: {
    kind: 'tablet',
    speaker: 'OGHAM TABLET II · OWEYNAGAT',
    lines: [
      'CELTS CALLED THIS LIMESTONE CAVERN OWEYNAGAT — THE CAVE OF THE CATS — AND BELIEVED IT WAS THE GATEWAY TO THE OTHERWORLD AT SAMHAIN (HALLOWEEN)!',
      'THE GUARDIAN’S STONE SHIELD TURNS ASIDE EVERY BLOW. LIGHT ALL THREE FLOOR RUNE BRAZIERS TO SHATTER ITS WARD, THEN STRIKE!',
    ],
  },
};

const _camForward = new THREE.Vector3();
const _toTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

function getFloorHeight(z: number): number {
  if (z >= 15.2) return 1.85;
  if (z <= 7.0) return 0.0;
  return ((z - 7.0) / 8.2) * 1.85;
}

export function createRathcroghan3DWorld(
  container: HTMLElement,
  options?: Rathcroghan3DOptions
): Rathcroghan3DWorld {
  const bossMaxHp = options?.bossMaxHp ?? DEFAULT_BOSS_MAX_HP;
  const hazardSpeedMult = options?.hazardSpeedMult ?? 1.0;
  const isEnragedHp = (hp: number) => hp <= Math.max(1, Math.floor(bossMaxHp / 3));
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(320, container.clientWidth || 800);
  const height = Math.max(200, container.clientHeight || 480);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0716);
  scene.fog = new THREE.FogExp2(0x110a20, 0.036);

  const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 75);
  camera.rotation.order = 'YXZ';

  // Subtle PMREM environment for bronze & stone highlights
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.26;
  pmrem.dispose();

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures: RathcroghanTextureLibrary = createRathcroghanTextures(maxAniso);

  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposablesMat.push(m);
    return m;
  };

  // =========================================================================
  // LIGHTING (Eerie twilight & Samhain cavern + flickering wall torches)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x6e5ea6, 0x1a1326, 0.72);
  scene.add(hemiLight);

  const outsideMoon = new THREE.DirectionalLight(0x9fb8ff, 0.85);
  outsideMoon.position.set(8, 16, 22);
  scene.add(outsideMoon);

  // Subtle cavern center eerie glow (shifts to warm gold on victory)
  const cavernAmbientPoint = new THREE.PointLight(0x5b3ea8, 3.6, 24, 1.35);
  cavernAmbientPoint.position.set(0, 5.2, CAVERN_CZ);
  scene.add(cavernAmbientPoint);

  const victoryGoldLight = new THREE.PointLight(0xffcb52, 0.0, 28, 1.1);
  victoryGoldLight.position.set(0, 4.4, CAVERN_CZ);
  scene.add(victoryGoldLight);

  // =========================================================================
  // SHARED PBR MATERIALS
  // =========================================================================
  const limestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.limestone.map,
      bumpMap: textures.limestone.bumpMap,
      bumpScale: 0.16,
      roughness: 0.9,
      metalness: 0.06,
    })
  );

  const cavernFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.cavernFloor.map,
      bumpMap: textures.cavernFloor.bumpMap,
      bumpScale: 0.14,
      roughness: 0.88,
      metalness: 0.08,
    })
  );

  const pillarMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pillarStone.map,
      bumpMap: textures.pillarStone.bumpMap,
      bumpScale: 0.14,
      roughness: 0.86,
      metalness: 0.06,
    })
  );

  const mossGrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.mossGrass.map,
      bumpMap: textures.mossGrass.bumpMap,
      bumpScale: 0.1,
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const tabletMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tablet.map,
      bumpMap: textures.tablet.bumpMap,
      bumpScale: 0.08,
      emissive: new THREE.Color(0x9a64ff),
      emissiveMap: textures.tablet.emissiveMap,
      emissiveIntensity: 1.05,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc98c38,
      roughness: 0.34,
      metalness: 0.84,
    })
  );

  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a2733,
      roughness: 0.56,
      metalness: 0.72,
    })
  );

  const circleColliders: ColliderCircle[] = [];
  const pillarColliders: ColliderCircle[] = [];

  // =========================================================================
  // 1. ROCKY HILLSIDE CLEFT (OUTSIDE ENTRANCE, z = 15.2..21.5)
  // =========================================================================
  const cleftFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(10, 8.5)), mossGrassMat);
  cleftFloor.rotation.x = -Math.PI / 2;
  cleftFloor.position.set(0, 1.85, 19.2);
  scene.add(cleftFloor);

  // Flanking craggy hillside rock walls framing the cave cleft
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const rock = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(2.1 + (i % 2) * 0.45, 0)),
        limestoneMat
      );
      rock.position.set(side * (4.1 + (i % 2) * 0.35), 2.9 + (i % 2) * 0.4, 15.6 + i * 1.65);
      rock.scale.set(0.95, 1.35, 1.15);
      rock.rotation.set(i * 0.4, i * 0.7, side * 0.2);
      scene.add(rock);
    }
  }
  // Rear rocky ridge behind spawn so player sees natural hillside behind them
  for (let i = -2; i <= 2; i++) {
    const ridge = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.2, 0)), limestoneMat);
    ridge.position.set(i * 2.1, 3.1, 21.3);
    ridge.scale.set(1.2, 1.15, 0.9);
    scene.add(ridge);
  }

  // Megalithic cave mouth portal lintel & jambs at z = 15.2
  const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 1.5, 1.8)), limestoneMat);
  lintel.position.set(0, 5.45, 15.1);
  scene.add(lintel);
  const grassyTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.55, 2.2)), mossGrassMat);
  grassyTop.position.set(0, 6.2, 15.1);
  scene.add(grassyTop);

  // =========================================================================
  // 2. WIDE DESCENDING STONE ENTRANCE TUNNEL (z = 15.2 down to 7.0)
  // =========================================================================
  const tunnelLen = 8.4;
  const slopeAngle = Math.atan2(1.85, 8.2);
  const tunnelFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(TUNNEL_HALF_W * 2 + 0.8, tunnelLen + 0.5)),
    cavernFloorMat
  );
  tunnelFloor.rotation.x = -Math.PI / 2 - slopeAngle;
  tunnelFloor.position.set(0, 0.925, 11.1);
  scene.add(tunnelFloor);

  // Tunnel ceiling
  const tunnelCeil = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(TUNNEL_HALF_W * 2 + 1.2, tunnelLen + 1.0)),
    limestoneMat
  );
  tunnelCeil.rotation.x = Math.PI / 2 - slopeAngle;
  tunnelCeil.position.set(0, 4.45, 11.1);
  scene.add(tunnelCeil);

  // Rugged limestone walls & rock ribs along both sides of tunnel
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.9, 5.2, tunnelLen + 1.2)),
      limestoneMat
    );
    wall.position.set(side * (TUNNEL_HALF_W + 0.45), 2.5, 11.1);
    scene.add(wall);

    // Protruding natural stone ribs & overhead arch lintels
    for (let k = 0; k < 5; k++) {
      const tz = 7.6 + k * 1.85;
      const fy = getFloorHeight(tz);
      const rib = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.72, 0)), limestoneMat);
      rib.position.set(side * (TUNNEL_HALF_W + 0.25), fy + 1.8, tz);
      rib.scale.set(0.65, 2.2, 0.85);
      scene.add(rib);
    }
  }

  // =========================================================================
  // 3. TWO GLOWING MOSSY CARVED OGHAM STONE TABLETS (Clean Tunnel Placement)
  // =========================================================================
  const tabletInfos: Array<{
    id: 'medb' | 'samhain';
    label: string;
    x: number;
    z: number;
    rotY: number;
    dialogue: RpgDialogue;
  }> = [
    {
      id: 'medb',
      label: 'OGHAM TABLET I · QUEEN MEDB',
      x: -1.48,
      z: 13.0,
      rotY: 0.36,
      dialogue: TABLET_DIALOGUES.medb,
    },
    {
      id: 'samhain',
      label: 'OGHAM TABLET II · OWEYNAGAT',
      x: 1.48,
      z: 9.4,
      rotY: -0.36,
      dialogue: TABLET_DIALOGUES.samhain,
    },
  ];

  const tabletTargets: Array<{
    id: string;
    label: string;
    x: number;
    y: number;
    z: number;
    dialogue: RpgDialogue;
  }> = [];

  for (const t of tabletInfos) {
    const fy = getFloorHeight(t.z);
    const tg = new THREE.Group();
    tg.position.set(t.x, fy, t.z);
    tg.rotation.y = t.rotY;

    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.22, 0.34)), limestoneMat);
    plinth.position.y = 0.11;
    tg.add(plinth);

    const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 1.18, 0.16)), tabletMat);
    slab.position.y = 0.8;
    tg.add(slab);

    const glow = new THREE.PointLight(0xaa74ff, 1.35, 3.8, 1.9);
    glow.position.set(0, 0.96, 0.32);
    tg.add(glow);

    scene.add(tg);
    circleColliders.push({ x: t.x, z: t.z, r: 0.42 });
    tabletTargets.push({
      id: t.id,
      label: t.label,
      x: t.x,
      y: fy + 0.92,
      z: t.z,
      dialogue: t.dialogue,
    });
  }

  // Pulsing golden STEP 1 beacon above Oweynagat Ogham Tablet II + shimmering golden seal across cavern entrance
  const briefingVisual = createBriefingVisual3D({
    beaconPos: { x: 1.48, y: getFloorHeight(9.4), z: 9.4 },
    sealPos: { x: 0, y: getFloorHeight(6.4) + 1.6, z: 6.4, width: 4.2, height: 3.2 },
  });
  scene.add(briefingVisual.group);

  // =========================================================================
  // 4. MAIN UNDERGROUND LIMESTONE CAVERN (Jagged Walls, Stalactites & 4 Pillars)
  // =========================================================================
  // Uneven cavern stone floor
  const floorGeo = trackGeo(new THREE.CircleGeometry(CAVERN_R + 1.6, 36));
  const fPos = floorGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    const fx = fPos.getX(i);
    const fy = fPos.getY(i);
    const bump = Math.sin(fx * 0.55) * Math.cos(fy * 0.55) * 0.055;
    fPos.setZ(i, bump);
  }
  floorGeo.computeVertexNormals();
  const cavernFloorMesh = new THREE.Mesh(floorGeo, cavernFloorMat);
  cavernFloorMesh.rotation.x = -Math.PI / 2;
  cavernFloorMesh.position.set(0, 0, CAVERN_CZ);
  scene.add(cavernFloorMesh);

  // Vaulted dark limestone dome ceiling
  const ceilGeo = trackGeo(new THREE.SphereGeometry(CAVERN_R + 1.8, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const cavernCeiling = new THREE.Mesh(ceilGeo, limestoneMat);
  cavernCeiling.scale.set(1, 0.68, 1);
  cavernCeiling.position.set(0, 1.0, CAVERN_CZ);
  cavernCeiling.material = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.limestone.map,
      bumpMap: textures.limestone.bumpMap,
      bumpScale: 0.18,
      roughness: 0.94,
      metalness: 0.04,
      side: THREE.BackSide,
    })
  );
  scene.add(cavernCeiling);

  // Jagged perimeter cavern rock wall segments (leaving clean opening at South tunnel z ≈ +7.2)
  const WALL_SEGMENTS = 30;
  for (let i = 0; i < WALL_SEGMENTS; i++) {
    const angle = (i / WALL_SEGMENTS) * Math.PI * 2;
    const wx = Math.sin(angle) * (CAVERN_R + 0.55);
    const wz = CAVERN_CZ + Math.cos(angle) * (CAVERN_R + 0.55);
    // Keep wide unobstructed gap at tunnel entrance (South: cos > 0.92, |wx| < 2.6)
    if (wz > 5.8 && Math.abs(wx) < 2.75) continue;

    const segH = 7.4 + ((i * 7) % 3) * 0.7;
    const segW = 2.95;
    const wallMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(segW, segH, 1.65)),
      limestoneMat
    );
    wallMesh.position.set(wx, segH * 0.45, wz);
    wallMesh.lookAt(0, segH * 0.45, CAVERN_CZ);
    scene.add(wallMesh);

    // Jagged overhanging crag rock jutting slightly inward
    if (i % 2 === 0) {
      const crag = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.45, 0)), limestoneMat);
      crag.position.set(
        Math.sin(angle) * (CAVERN_R + 0.1),
        1.5 + (i % 3) * 1.4,
        CAVERN_CZ + Math.cos(angle) * (CAVERN_R + 0.1)
      );
      crag.scale.set(1.0, 1.8, 0.8);
      crag.rotation.set(i * 0.3, angle, i * 0.2);
      scene.add(crag);
    }
  }

  // Hanging Limestone Stalactites from Cavern Ceiling & Tunnel Edges
  const stalactiteGeo = trackGeo(new THREE.ConeGeometry(0.45, 2.2, 6));
  const stalactiteCoords: Array<[number, number, number, number]> = [
    [-6.2, 6.8, -1.5, 1.15],
    [6.4, 6.6, -1.8, 1.0],
    [-7.1, 6.4, -7.8, 1.25],
    [6.9, 6.5, -7.5, 1.1],
    [-2.0, 7.6, -11.5, 1.3],
    [2.4, 7.5, -11.2, 1.05],
    [0.0, 7.9, -4.2, 1.35],
    [-3.2, 7.4, -4.5, 0.95],
    [3.4, 7.3, -3.9, 1.0],
    [-5.0, 6.9, 2.0, 0.9],
    [5.1, 6.9, 2.2, 1.05],
    [-1.6, 3.85, 11.4, 0.55],
    [1.65, 3.5, 9.6, 0.5],
  ];
  for (const [sx, sy, sz, sc] of stalactiteCoords) {
    const st = new THREE.Mesh(stalactiteGeo, limestoneMat);
    st.rotation.x = Math.PI; // Point downward
    st.scale.set(sc * 0.78, sc, sc * 0.78);
    st.position.set(sx, sy, sz);
    scene.add(st);
  }

  // 4 Mossy Stone Pillars for Tactical Cover Against Spectral Orbs
  const pillarCoords: Array<[number, number]> = [
    [-3.9, -0.4],
    [3.9, -0.4],
    [-3.9, -8.0],
    [3.9, -8.0],
  ];
  const pillarShaftGeo = trackGeo(new THREE.CylinderGeometry(0.76, 0.88, 7.8, 10));
  const pillarBaseGeo = trackGeo(new THREE.CylinderGeometry(0.96, 1.06, 0.48, 10));

  for (const [px, pz] of pillarCoords) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);

    const base = new THREE.Mesh(pillarBaseGeo, limestoneMat);
    base.position.y = 0.24;
    pg.add(base);

    const shaft = new THREE.Mesh(pillarShaftGeo, pillarMat);
    shaft.position.y = 3.9;
    pg.add(shaft);

    const cap = new THREE.Mesh(pillarBaseGeo, limestoneMat);
    cap.position.y = 7.3;
    pg.add(cap);

    scene.add(pg);
    const col: ColliderCircle = { x: px, z: pz, r: 0.88 };
    circleColliders.push(col);
    pillarColliders.push(col);
  }

  // =========================================================================
  // 5. FLICKERING WALL TORCHES & DRIFTING SAMHAIN WISPS (THREE.Points)
  // =========================================================================
  const torchLights: Array<{ light: THREE.PointLight; flame: THREE.Mesh; baseI: number; seed: number }> = [];
  const torchFlameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffa634,
      transparent: true,
      opacity: 0.92,
    })
  );
  const torchStickGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.65, 6));
  const torchFlameGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.32, 6));

  const torchSpots: Array<[number, number, number]> = [
    [-1.95, getFloorHeight(13.8) + 1.95, 13.8],
    [1.95, getFloorHeight(8.4) + 1.95, 8.4],
    [-8.6, 2.35, 1.6],
    [8.6, 2.35, 1.6],
    [-8.4, 2.35, -10.2],
    [8.4, 2.35, -10.2],
  ];

  torchSpots.forEach(([tx, ty, tz], idx) => {
    const stick = new THREE.Mesh(torchStickGeo, darkIronMat);
    stick.position.set(tx, ty - 0.25, tz);
    scene.add(stick);

    const flame = new THREE.Mesh(torchFlameGeo, torchFlameMat);
    flame.position.set(tx, ty + 0.16, tz);
    scene.add(flame);

    const light = new THREE.PointLight(0xff8e2c, 4.2, 11.5, 1.65);
    light.position.set(tx, ty + 0.28, tz);
    scene.add(light);

    torchLights.push({ light, flame, baseI: 4.2, seed: idx * 1.7 + 0.4 });
  });

  // Drifting Eerie Blue & Samhain Amber Wisps (THREE.Points)
  const WISP_COUNT_EACH = 36;
  const makeWispSystem = (tex: THREE.CanvasTexture, seedOffset: number) => {
    const pos = new Float32Array(WISP_COUNT_EACH * 3);
    const seeds = new Float32Array(WISP_COUNT_EACH);
    for (let i = 0; i < WISP_COUNT_EACH; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.5 + Math.random() * (CAVERN_R - 1.8);
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.7 + Math.random() * 5.2;
      pos[i * 3 + 2] = CAVERN_CZ + Math.sin(a) * r;
      seeds[i] = seedOffset + i * 0.67;
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = trackMat(
      new THREE.PointsMaterial({
        map: tex,
        size: 0.42,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const points = new THREE.Points(geo, mat);
    scene.add(points);
    return { geo, seeds };
  };
  const blueWisps = makeWispSystem(textures.wispBlue, 0);
  const amberWisps = makeWispSystem(textures.wispAmber, 40);

  // =========================================================================
  // 6. THREE STONE RUNE BRAZIERS (Behind Distinct Pillars + Tall Light Beams!)
  // =========================================================================
  interface BrazierNode {
    index: 0 | 1 | 2;
    name: string;
    x: number;
    z: number;
    lit: boolean;
    beamMat: THREE.MeshBasicMaterial;
    beamCoreMat: THREE.MeshBasicMaterial;
    runeMat: THREE.MeshBasicMaterial;
    flameGroup: THREE.Group;
    light: THREE.PointLight;
  }

  const brazierConfigs: Array<{ index: 0 | 1 | 2; name: string; x: number; z: number }> = [
    { index: 0, name: 'WEST RUNE BRAZIER', x: -7.6, z: -1.6 },
    { index: 1, name: 'NORTH RUNE BRAZIER', x: 0.0, z: -12.0 },
    { index: 2, name: 'EAST RUNE BRAZIER', x: 7.6, z: -6.8 },
  ];

  const braziers: BrazierNode[] = [];
  const brazierPedestalGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.6, 0.92, 8));
  const brazierBowlGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.36, 0.36, 8));
  const beamGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.72, 8.4, 12, 1, true));
  const beamCoreGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 8.4, 10, 1, true));
  const runeRingGeo = trackGeo(new THREE.PlaneGeometry(3.2, 3.2));

  for (const cfg of brazierConfigs) {
    const bg = new THREE.Group();
    bg.position.set(cfg.x, 0, cfg.z);

    // Carved floor rune circle
    const runeMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.runeFloor,
        color: 0x62d8ff,
        transparent: true,
        opacity: 0.76,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const runeFloorMesh = new THREE.Mesh(runeRingGeo, runeMat);
    runeFloorMesh.rotation.x = -Math.PI / 2;
    runeFloorMesh.position.y = 0.04;
    bg.add(runeFloorMesh);

    const ped = new THREE.Mesh(brazierPedestalGeo, pillarMat);
    ped.position.y = 0.46;
    bg.add(ped);

    const bowl = new THREE.Mesh(brazierBowlGeo, darkIronMat);
    bowl.position.y = 1.06;
    bg.add(bowl);

    // Tall vertical beacon beam + bright inner core so pupils spot all 3 braziers easily behind pillars!
    const beamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x56c8ff,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.y = 4.35;
    bg.add(beamMesh);

    const beamCoreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xaef0ff,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const beamCoreMesh = new THREE.Mesh(beamCoreGeo, beamCoreMat);
    beamCoreMesh.position.y = 4.35;
    bg.add(beamCoreMesh);

    // Blazing Samhain fire cones (shown when lit!)
    const flameGroup = new THREE.Group();
    flameGroup.position.y = 1.24;
    flameGroup.visible = false;
    const fOuter = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.38, 0.92, 7)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xff6b14, transparent: true, opacity: 0.9 }))
    );
    fOuter.position.y = 0.42;
    flameGroup.add(fOuter);
    const fInner = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.22, 0.64, 6)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xffe469, transparent: true, opacity: 0.95 }))
    );
    fInner.position.y = 0.34;
    flameGroup.add(fInner);
    bg.add(flameGroup);

    const light = new THREE.PointLight(0x52c6ff, 3.4, 10.5, 1.5);
    light.position.y = 2.0;
    bg.add(light);

    scene.add(bg);
    circleColliders.push({ x: cfg.x, z: cfg.z, r: 0.62 });

    braziers.push({
      index: cfg.index,
      name: cfg.name,
      x: cfg.x,
      z: cfg.z,
      lit: false,
      beamMat,
      beamCoreMat,
      runeMat,
      flameGroup,
      light,
    });
  }

  // =========================================================================
  // 7. THE OTHERWORLD GUARDIAN (Towering Doom-Style Pixel Boss + Shield Aura)
  // =========================================================================
  const bossGroup = new THREE.Group();
  bossGroup.position.set(0, 0, CAVERN_CZ);

  const bossSpriteMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.guardianShielded,
      transparent: true,
      alphaTest: 0.08,
    })
  );
  const bossSprite = new THREE.Sprite(bossSpriteMat);
  bossSprite.scale.set(2.75, 3.4, 1);
  bossSprite.position.y = 1.72;
  bossGroup.add(bossSprite);

  // Glowing runic stone shield aura around Guardian
  const shieldAuraGroup = new THREE.Group();
  shieldAuraGroup.position.y = 1.65;

  const shieldShellMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x9b5eff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const shieldShell = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(1.52, 1)), shieldShellMat);
  shieldAuraGroup.add(shieldShell);

  const shieldWireMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x72f2ff,
      wireframe: true,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const shieldWire = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(1.58, 1)), shieldWireMat);
  shieldAuraGroup.add(shieldWire);

  bossGroup.add(shieldAuraGroup);

  const bossLight = new THREE.PointLight(0x9a5eff, 4.5, 10.5, 1.5);
  bossLight.position.y = 2.0;
  bossGroup.add(bossLight);
  scene.add(bossGroup);

  // Shared geometry/materials for slow spectral orbs & defeat smoke puffs
  const orbCoreGeo = trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
  const orbCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xbef8ff,
    })
  );
  const orbGlowMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.orbGlow,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const activeOrbs: SpectralOrb[] = [];
  const smokeParticles: SmokeParticle[] = [];

  const spawnSmokeBurst = (cx: number, cy: number, cz: number, count: number, spread: number) => {
    for (let i = 0; i < count; i++) {
      const mat = trackMat(
        new THREE.SpriteMaterial({
          map: textures.smokePuff,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        })
      );
      const sp = new THREE.Sprite(mat);
      const sc = 0.6 + Math.random() * 0.7;
      sp.scale.set(sc, sc, 1);
      sp.position.set(
        cx + (Math.random() - 0.5) * spread,
        cy + (Math.random() - 0.5) * spread,
        cz + (Math.random() - 0.5) * spread
      );
      scene.add(sp);
      const maxLife = 0.8 + Math.random() * 0.75;
      smokeParticles.push({
        sprite: sp,
        vx: (Math.random() - 0.5) * 1.8,
        vy: 0.8 + Math.random() * 1.4,
        vz: (Math.random() - 0.5) * 1.8,
        life: maxLife,
        maxLife,
      });
    }
  };

  // =========================================================================
  // 8. SPINNING 3D "SAMHAIN LANTERN" RELIC (Spawns at Cavern Center on Victory)
  // =========================================================================
  const relicGroup = new THREE.Group();
  relicGroup.position.set(0, 1.45, CAVERN_CZ);
  relicGroup.visible = false;

  const lanternBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 8)), bronzeMat);
  lanternBase.position.y = -0.34;
  relicGroup.add(lanternBase);

  const lanternRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36, 0.28, 8)), bronzeMat);
  lanternRoof.position.y = 0.34;
  relicGroup.add(lanternRoof);

  const lanternRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.028, 6, 16)), bronzeMat);
  lanternRing.position.y = 0.52;
  relicGroup.add(lanternRing);

  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.62, 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strut = new THREE.Mesh(strutGeo, bronzeMat);
    strut.position.set(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24);
    relicGroup.add(strut);
  }

  const lanternCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd76a,
      emissive: new THREE.Color(0xc46eff),
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  const lanternCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), lanternCoreMat);
  relicGroup.add(lanternCore);

  const relicHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.56, 0.03, 8, 28)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd45e,
        emissive: new THREE.Color(0xff9a24),
        emissiveIntensity: 0.9,
        roughness: 0.22,
        metalness: 0.88,
      })
    )
  );
  relicGroup.add(relicHalo);

  const relicLight = new THREE.PointLight(0xffcb54, 6.5, 11.0, 1.4);
  relicGroup.add(relicLight);
  scene.add(relicGroup);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // =========================================================================
  // GAMEPLAY STATE & COLLISION ENGINE
  // =========================================================================
  const player = {
    x: 0.0,
    z: 18.2,
    yaw: 0.0,
    pitch: -0.04,
    bobPhase: 0.0,
  };

  let bossHp = bossMaxHp;
  let bossDefeated = false;
  let relicCollected = false;
  let shieldDownTimeLeft = 0;
  let bossPatrolAngle = 0;
  let bossX = 0;
  let bossZ = CAVERN_CZ;
  let bossHurtFlash = 0;
  let bossDissolveTimer = 0;
  let orbCooldown = 2.4;
  let telegraphTimer = 0;
  let relicRiseY = 1.1;

  const setBrazierState = (b: BrazierNode, lit: boolean) => {
    b.lit = lit;
    b.flameGroup.visible = lit;
    if (lit) {
      b.beamMat.color.setHex(0xffae2b);
      b.beamMat.opacity = 0.36;
      b.beamCoreMat.color.setHex(0xfff099);
      b.beamCoreMat.opacity = 0.48;
      b.runeMat.color.setHex(0xffc94d);
      b.light.color.setHex(0xff9924);
      b.light.intensity = 6.2;
    } else {
      b.beamMat.color.setHex(0x56c8ff);
      b.beamMat.opacity = 0.28;
      b.beamCoreMat.color.setHex(0xaef0ff);
      b.beamCoreMat.opacity = 0.36;
      b.runeMat.color.setHex(0x62d8ff);
      b.light.color.setHex(0x52c6ff);
      b.light.intensity = 3.4;
    }
  };

  const extinguishAllBraziers = () => {
    for (const b of braziers) setBrazierState(b, false);
  };

  const clearOrbs = () => {
    while (activeOrbs.length > 0) {
      const o = activeOrbs.pop()!;
      scene.remove(o.group);
    }
  };

  const resolveCollision = (rawX: number, rawZ: number) => {
    let x = rawX;
    let z = rawZ;

    for (let pass = 0; pass < 3; pass++) {
      // 1. World perimeter: hillside cleft -> descending tunnel -> circular limestone cavern
      if (z > 15.2) {
        x = Math.max(-2.75, Math.min(2.75, x));
        z = Math.min(18.8, z);
      } else if (z > 6.6) {
        const halfLimit = TUNNEL_HALF_W - PLAYER_RADIUS;
        x = Math.max(-halfLimit, Math.min(halfLimit, x));
      } else {
        const inTunnelMouth = z > 5.7 && Math.abs(x) < TUNNEL_HALF_W - PLAYER_RADIUS;
        const dx = x;
        const dz = z - CAVERN_CZ;
        const r = Math.hypot(dx, dz);
        const maxR = CAVERN_R - PLAYER_RADIUS;
        if (!inTunnelMouth && r > maxR) {
          const s = maxR / Math.max(0.001, r);
          x = dx * s;
          z = CAVERN_CZ + dz * s;
        }
      }

      // 2. Solid circular obstacles (Ogham tablets, 4 mossy pillars, 2 stone braziers)
      for (const c of circleColliders) {
        const dx = x - c.x;
        const dz = z - c.z;
        const d = Math.hypot(dx, dz);
        const minD = c.r + PLAYER_RADIUS;
        if (d < minD && d > 0.0001) {
          x = c.x + (dx / d) * minD;
          z = c.z + (dz / d) * minD;
        }
      }

      // 3. Soft collision against living boss body so player can't walk right through it
      if (!bossDefeated) {
        const dx = x - bossX;
        const dz = z - bossZ;
        const d = Math.hypot(dx, dz);
        const minD = 1.05 + PLAYER_RADIUS;
        if (d < minD && d > 0.0001) {
          x = bossX + (dx / d) * minD;
          z = bossZ + (dz / d) * minD;
        }
      }
    }

    return { x, z };
  };

  const getFocusedTarget = (): RathcroghanFocusedTarget | null => {
    camera.getWorldDirection(_camForward);
    const py = getFloorHeight(player.z) + EYE_HEIGHT;

    // 1. Spinning 3D Samhain Lantern Relic after defeating the Guardian
    if (bossDefeated && !relicCollected) {
      const dist = Math.hypot(0 - player.x, CAVERN_CZ - player.z);
      if (dist <= 3.6) {
        _toTarget.set(-player.x, relicRiseY - py, CAVERN_CZ - player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.42 || dist < 2.3) {
          return {
            kind: 'relic',
            id: 'samhain_lantern',
            label: 'SAMHAIN LANTERN RELIC',
            buttonText: 'COLLECT',
          };
        }
      }
    }

    let bestScore = -1;
    let best: RathcroghanFocusedTarget | null = null;

    // 2. Two glowing mossy Ogham stone tablets along tunnel
    for (const tab of tabletTargets) {
      const dist = Math.hypot(tab.x - player.x, tab.z - player.z);
      if (dist <= 3.25) {
        _toTarget.set(tab.x - player.x, tab.y - py, tab.z - player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.5 || dist < 1.8) {
          const score = dot * 2.1 - dist * 0.25;
          if (score > bestScore) {
            bestScore = score;
            best = {
              kind: 'tablet',
              id: tab.id,
              label: tab.label,
              buttonText: 'READ',
              dialogue: tab.dialogue,
            };
          }
        }
      }
    }

    // 3. Two Stone Rune Braziers on opposite sides of cavern
    if (!bossDefeated && shieldDownTimeLeft <= 0) {
      for (const b of braziers) {
        if (b.lit) continue;
        const dist = Math.hypot(b.x - player.x, b.z - player.z);
        if (dist <= 3.35) {
          _toTarget.set(b.x - player.x, 1.35 - py, b.z - player.z).normalize();
          const dot = _camForward.dot(_toTarget);
          if (dot > 0.45 || dist < 2.05) {
            const score = dot * 2.3 - dist * 0.22;
            if (score > bestScore) {
              bestScore = score;
              best = {
                kind: 'brazier',
                id: `brazier_${b.index}`,
                label: b.name,
                buttonText: 'LIGHT!',
                brazierIndex: b.index,
              };
            }
          }
        }
      }
    }

    // 4. Otherworld Guardian Boss (generous melee staff range!)
    if (!bossDefeated) {
      const dist = Math.hypot(bossX - player.x, bossZ - player.z);
      if (dist <= 4.4) {
        _toTarget.set(bossX - player.x, 1.65 - py, bossZ - player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.44 || dist < 2.5) {
          const isShielded = shieldDownTimeLeft <= 0;
          const score = dot * 2.2 - dist * 0.18 + (isShielded ? 0 : 0.8);
          if (score > bestScore) {
            bestScore = score;
            best = {
              kind: 'boss',
              id: 'otherworld_guardian',
              label: isShielded ? 'GUARDIAN (SHIELDED)' : 'OTHERWORLD GUARDIAN',
              buttonText: isShielded ? 'STRIKE' : 'STRIKE!',
              bossShielded: isShielded,
            };
          }
        }
      }
    }

    return best;
  };

  const lightBrazier = (index: 0 | 1 | 2): BrazierLightResult => {
    const b = braziers[index];
    if (!b || b.lit || bossDefeated || shieldDownTimeLeft > 0) {
      const litCount = braziers.filter((n) => n.lit).length;
      return { newlyLit: false, allLit: false, litCount };
    }

    setBrazierState(b, true);
    const litCount = braziers.filter((n) => n.lit).length;
    const allLit = litCount === braziers.length;
    if (allLit) {
      shieldDownTimeLeft = SHIELD_DOWN_DURATION;
      telegraphTimer = 0;
      clearOrbs();
      spawnSmokeBurst(bossX, 1.7, bossZ, 14, 1.6);
    }
    return { newlyLit: true, allLit, litCount };
  };

  const attemptStaffStrike = (): StaffStrikeResult => {
    if (bossDefeated) {
      return { outcome: 'miss', remainingHp: 0, enragedPhase: false };
    }

    const dist = Math.hypot(bossX - player.x, bossZ - player.z);
    camera.getWorldDirection(_camForward);
    const py = getFloorHeight(player.z) + EYE_HEIGHT;
    _toTarget.set(bossX - player.x, 1.65 - py, bossZ - player.z).normalize();
    const dot = _camForward.dot(_toTarget);

    if (dist > 4.65 || (dot < 0.35 && dist > 2.5)) {
      return { outcome: 'miss', remainingHp: bossHp, enragedPhase: isEnragedHp(bossHp) };
    }

    if (shieldDownTimeLeft <= 0) {
      // Shield deflects the blow!
      spawnSmokeBurst(bossX, 1.6, bossZ, 5, 1.0);
      return { outcome: 'blocked', remainingHp: bossHp, enragedPhase: isEnragedHp(bossHp) };
    }

    // Direct hit while shield is down!
    bossHp = Math.max(0, bossHp - 1);
    bossHurtFlash = 0.55;
    spawnSmokeBurst(bossX, 1.75, bossZ, 10, 1.4);

    if (bossHp <= 0) {
      bossDefeated = true;
      shieldDownTimeLeft = 0;
      bossDissolveTimer = 1.2;
      clearOrbs();
      spawnSmokeBurst(bossX, 1.8, bossZ, 26, 2.2);
      relicGroup.visible = true;
      relicRiseY = 0.8;
      // Keep both braziers warmly lit in golden celebration!
      for (const b of braziers) setBrazierState(b, true);
      return { outcome: 'defeated', remainingHp: 0, enragedPhase: false };
    }

    // Re-raise ward after landing a hit so each HP requires lighting the braziers cleanly
    shieldDownTimeLeft = 0;
    extinguishAllBraziers();
    orbCooldown = isEnragedHp(bossHp) ? 1.5 : 2.1;
    return {
      outcome: 'hit',
      remainingHp: bossHp,
      enragedPhase: isEnragedHp(bossHp),
    };
  };

  const collectRelic = () => {
    if (!bossDefeated || relicCollected) return false;
    relicCollected = true;
    relicGroup.visible = false;
    return true;
  };

  const resetCavern = () => {
    bossHp = bossMaxHp;
    bossDefeated = false;
    relicCollected = false;
    shieldDownTimeLeft = 0;
    bossPatrolAngle = 0;
    bossX = 0;
    bossZ = CAVERN_CZ;
    bossHurtFlash = 0;
    bossDissolveTimer = 0;
    orbCooldown = 2.4;
    telegraphTimer = 0;
    relicRiseY = 1.1;

    bossGroup.visible = true;
    bossSpriteMat.opacity = 1;
    bossSpriteMat.color.setHex(0xffffff);
    shieldAuraGroup.visible = true;
    relicGroup.visible = false;
    victoryGoldLight.intensity = 0;
    cavernAmbientPoint.color.setHex(0x5b3ea8);
    cavernAmbientPoint.intensity = 3.6;

    extinguishAllBraziers();
    clearOrbs();

    player.x = 0.0;
    player.z = 18.2;
    player.yaw = 0.0;
    player.pitch = -0.04;
    player.bobPhase = 0;
    briefingVisual.setUnlocked(false);
  };

  const update = (
    dt: number,
    elapsed: number,
    isMoving: boolean,
    playerInvuln: boolean,
    paused: boolean
  ): RathcroghanStepEvents => {
    const events: RathcroghanStepEvents = {
      playerHit: false,
      shieldRestored: false,
      orbFired: false,
    };

    // 1. Camera with smooth descending tunnel floor height + subtle walk bob
    if (isMoving) {
      player.bobPhase += dt * 9.6;
    } else {
      player.bobPhase = THREE.MathUtils.damp(
        player.bobPhase,
        Math.round(player.bobPhase / Math.PI) * Math.PI,
        6,
        dt
      );
    }
    const bobOffset = isMoving ? Math.sin(player.bobPhase) * 0.04 : 0;
    const floorY = getFloorHeight(player.z);
    camera.position.set(player.x, floorY + EYE_HEIGHT + bobOffset, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    // 2. Flickering wall torches, Ogham tablets & Rune Braziers
    for (const t of torchLights) {
      const f = Math.sin(elapsed * 9.4 + t.seed) * 0.55 + Math.sin(elapsed * 17.8 + t.seed) * 0.25;
      t.light.intensity = t.baseI + f;
      t.flame.scale.set(1.0 - f * 0.05, 1.0 + f * 0.16, 1.0 - f * 0.05);
    }
    tabletMat.emissiveIntensity = 0.9 + Math.sin(elapsed * 2.6) * 0.22;

    for (const b of braziers) {
      if (b.lit) {
        const bf = Math.sin(elapsed * 11.2 + b.index * 2.1) * 0.14;
        b.flameGroup.scale.set(1.0, 1.0 + bf, 1.0);
        b.beamMat.opacity = 0.34 + Math.sin(elapsed * 5.0 + b.index) * 0.06;
        b.beamCoreMat.opacity = 0.46 + Math.sin(elapsed * 6.4 + b.index) * 0.08;
      } else {
        b.beamMat.opacity = 0.25 + Math.sin(elapsed * 2.8 + b.index * 1.4) * 0.06;
        b.beamCoreMat.opacity = 0.34 + Math.sin(elapsed * 3.4 + b.index * 1.4) * 0.08;
      }
    }

    // 3. Drifting blue & amber Samhain wisps
    const updateWisps = (sys: { geo: THREE.BufferGeometry; seeds: Float32Array }, speed: number) => {
      const attr = sys.geo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < WISP_COUNT_EACH; i++) {
        const s = sys.seeds[i];
        arr[i * 3] += Math.sin(elapsed * 0.9 + s) * dt * 0.25;
        arr[i * 3 + 1] += Math.cos(elapsed * 1.1 + s * 1.3) * dt * speed;
        arr[i * 3 + 2] += Math.cos(elapsed * 0.8 + s) * dt * 0.25;
        if (arr[i * 3 + 1] < 0.6) arr[i * 3 + 1] = 0.6;
        if (arr[i * 3 + 1] > 6.0) arr[i * 3 + 1] = 6.0;
      }
      attr.needsUpdate = true;
    };
    updateWisps(blueWisps, 0.22);
    updateWisps(amberWisps, 0.18);

    // 4. Boss Combat AI (when not paused by dialogue/relic card)
    const inCavern = player.z < 6.4;

    if (!bossDefeated && !paused) {
      // Shield-down countdown
      if (shieldDownTimeLeft > 0) {
        shieldDownTimeLeft = Math.max(0, shieldDownTimeLeft - dt);
        if (shieldDownTimeLeft === 0) {
          extinguishAllBraziers();
          events.shieldRestored = true;
        }
      }

      const isFinalPhase = isEnragedHp(bossHp);
      const patrolSpeed = (shieldDownTimeLeft > 0 ? 0.28 : isFinalPhase ? 1.18 : 0.72) * hazardSpeedMult;
      bossPatrolAngle += dt * patrolSpeed;

      // Figure-8 / orbital patrol inside the 4 central pillars
      const patrolR = 2.05;
      bossX = Math.sin(bossPatrolAngle) * patrolR;
      bossZ = CAVERN_CZ + Math.sin(bossPatrolAngle * 2) * 1.25;
      bossGroup.position.set(bossX, 0, bossZ);
      bossSprite.position.y = 1.72 + Math.sin(elapsed * (isFinalPhase ? 5.2 : 3.2)) * 0.08;

      // Shield aura visibility & rotation
      const shielded = shieldDownTimeLeft <= 0;
      shieldAuraGroup.visible = shielded;
      if (shielded) {
        shieldShell.rotation.y += dt * (isFinalPhase ? 1.6 : 0.9);
        shieldWire.rotation.y -= dt * (isFinalPhase ? 2.0 : 1.1);
        shieldWire.rotation.x += dt * 0.5;
      }

      // Boss sprite state & hurt flash
      if (bossHurtFlash > 0) {
        bossHurtFlash = Math.max(0, bossHurtFlash - dt);
        const blink = Math.floor(bossHurtFlash * 22) % 2 === 0;
        bossSpriteMat.color.setHex(blink ? 0xffffff : 0xff6666);
      } else {
        bossSpriteMat.color.setHex(isFinalPhase && shielded ? 0xffd0e0 : 0xffffff);
      }

      if (!shielded) {
        bossSpriteMat.map = textures.guardianVulnerable;
        bossLight.color.setHex(0xffae34);
      } else if (telegraphTimer > 0) {
        bossSpriteMat.map = textures.guardianTelegraph;
        bossLight.color.setHex(0xff4c7c);
      } else {
        bossSpriteMat.map = textures.guardianShielded;
        bossLight.color.setHex(isFinalPhase ? 0xd94cff : 0x9a5eff);
      }

      // Periodically fire slow, clearly telegraphed spectral orbs when player is in cavern & shield is up
      if (inCavern && shielded) {
        if (telegraphTimer > 0) {
          telegraphTimer -= dt;
          if (telegraphTimer <= 0) {
            // Fire spectral orb toward player's current position!
            const dx = player.x - bossX;
            const dz = player.z - bossZ;
            const len = Math.max(0.01, Math.hypot(dx, dz));
            const orbSpeed = (isFinalPhase ? 5.5 : 4.3) * hazardSpeedMult;

            const og = new THREE.Group();
            og.position.set(bossX, 1.48, bossZ);
            const core = new THREE.Mesh(orbCoreGeo, orbCoreMat);
            og.add(core);
            const halo = new THREE.Sprite(orbGlowMat);
            halo.scale.set(1.25, 1.25, 1);
            og.add(halo);
            scene.add(og);

            activeOrbs.push({
              group: og,
              x: bossX,
              y: 1.48,
              z: bossZ,
              vx: (dx / len) * orbSpeed,
              vz: (dz / len) * orbSpeed,
              life: 6.0,
            });
            events.orbFired = true;
            orbCooldown = isFinalPhase ? 1.85 : 2.55;
          }
        } else {
          orbCooldown -= dt;
          if (orbCooldown <= 0) {
            telegraphTimer = 0.65;
          }
        }
      }
    } else if (bossDefeated) {
      // Boss flash & dissolve in pixel smoke!
      if (bossDissolveTimer > 0) {
        bossDissolveTimer = Math.max(0, bossDissolveTimer - dt);
        const blink = Math.floor(bossDissolveTimer * 24) % 2 === 0;
        bossSpriteMat.opacity = Math.max(0, bossDissolveTimer / 1.2);
        bossSpriteMat.color.setHex(blink ? 0xffe885 : 0xffffff);
        shieldAuraGroup.visible = false;
        if (bossDissolveTimer <= 0) {
          bossGroup.visible = false;
        }
      }

      // Warm golden illumination across the cavern!
      victoryGoldLight.intensity = THREE.MathUtils.damp(victoryGoldLight.intensity, 12.5, 2.0, dt);
      cavernAmbientPoint.color.lerp(new THREE.Color(0xffbe52), Math.min(1, dt * 1.6));
      cavernAmbientPoint.intensity = THREE.MathUtils.damp(cavernAmbientPoint.intensity, 5.6, 2.0, dt);

      // Rising spinning 3D Samhain Lantern Relic
      if (!relicCollected) {
        relicRiseY = THREE.MathUtils.damp(relicRiseY, 1.72, 2.4, dt);
        relicGroup.position.y = relicRiseY + Math.sin(elapsed * 3.2) * 0.08;
        relicGroup.rotation.y += dt * 1.5;
        relicHalo.rotation.x = elapsed * 1.6;
      }
    }

    // 5. Update active Spectral Orbs (collide with 4 stone pillars, cavern wall, or player)
    if (!paused) {
      for (let i = activeOrbs.length - 1; i >= 0; i--) {
        const orb = activeOrbs[i];
        orb.life -= dt;
        orb.x += orb.vx * dt;
        orb.z += orb.vz * dt;
        orb.group.position.set(orb.x, orb.y + Math.sin(elapsed * 12 + i) * 0.06, orb.z);

        let remove = orb.life <= 0;

        // Pillar cover collision!
        if (!remove) {
          for (const p of pillarColliders) {
            if (Math.hypot(orb.x - p.x, orb.z - p.z) < p.r + 0.28) {
              spawnSmokeBurst(orb.x, orb.y, orb.z, 5, 0.5);
              remove = true;
              break;
            }
          }
        }

        // Cavern wall collision
        if (!remove && Math.hypot(orb.x, orb.z - CAVERN_CZ) > CAVERN_R - 0.15) {
          remove = true;
        }

        // Player hit check (respects 1.5s invincibility frames)
        if (!remove && !playerInvuln && Math.hypot(orb.x - player.x, orb.z - player.z) < 0.72) {
          events.playerHit = true;
          remove = true;
        }

        if (remove) {
          scene.remove(orb.group);
          activeOrbs.splice(i, 1);
        }
      }
    }

    // 6. Update pixel smoke puffs
    for (let i = smokeParticles.length - 1; i >= 0; i--) {
      const sp = smokeParticles[i];
      sp.life -= dt;
      sp.sprite.position.x += sp.vx * dt;
      sp.sprite.position.y += sp.vy * dt;
      sp.sprite.position.z += sp.vz * dt;
      const mat = sp.sprite.material as THREE.SpriteMaterial;
      mat.opacity = Math.max(0, (sp.life / sp.maxLife) * 0.9);
      if (sp.life <= 0) {
        scene.remove(sp.sprite);
        smokeParticles.splice(i, 1);
      }
    }

    briefingVisual.update(elapsed, dt);

    renderer.render(scene, camera);
    return events;
  };

  const resize = (newW: number, newH: number) => {
    const w = Math.max(240, newW);
    const h = Math.max(160, newH);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  };

  const dispose = () => {
    briefingVisual.dispose();
    clearOrbs();
    for (const sp of smokeParticles) scene.remove(sp.sprite);
    smokeParticles.length = 0;
    for (const g of disposablesGeo) g.dispose();
    for (const m of disposablesMat) m.dispose();
    textures.dispose();
    envRT.dispose();
    renderer.dispose();
    if (renderer.domElement.parentElement === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    camera,
    renderer,
    isSoftwareGl,
    player,
    get bossHp() {
      return bossHp;
    },
    get bossMaxHp() {
      return bossMaxHp;
    },
    get shieldDownTimeLeft() {
      return shieldDownTimeLeft;
    },
    get braziersLit(): [boolean, boolean, boolean] {
      return [braziers[0].lit, braziers[1].lit, braziers[2].lit];
    },
    get bossDefeated() {
      return bossDefeated;
    },
    get relicCollected() {
      return relicCollected;
    },
    get playerInCavern() {
      return player.z < 6.4;
    },
    resolveCollision,
    getFocusedTarget,
    lightBrazier,
    attemptStaffStrike,
    collectRelic,
    setBriefingUnlocked: briefingVisual.setUnlocked,
    resetCavern,
    update,
    resize,
    dispose,
  };
}
