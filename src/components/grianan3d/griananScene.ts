import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RpgDialogue } from '../rpg/rpgData';
import {
  createGriananTextures,
  GriananTextureLibrary,
} from './griananTextures';
import { createBriefingVisual3D } from '../../utils/threeBriefingBeacon';

export interface GriananFocusedTarget {
  kind: 'npc' | 'tablet' | 'keystone' | 'altar' | 'boar' | 'relic';
  id: string;
  label: string;
  buttonText: string;
  dialogue?: RpgDialogue;
  keystoneIndex?: 0 | 1 | 2;
  boarIndex?: number;
}

export interface GriananStepEvents {
  playerHit: boolean;
  plateTriggered: boolean;
  wallShattered: boolean;
  boarGrunt: boolean;
  boarBonked: boolean;
}

interface ColliderCircle {
  x: number;
  z: number;
  r: number;
}

interface BoarEntity {
  index: number;
  x: number;
  z: number;
  homeAngle: number;
  state: 'patrol' | 'telegraph' | 'charge' | 'stunned';
  timer: number;
  cooldown: number;
  dirX: number;
  dirZ: number;
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
}

interface RubbleChunk {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
}

interface DustParticle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface Grianan3DWorld {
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
  collectedKeystones: number;
  gateOpened: boolean;
  wallShattered: boolean;
  altarActivated: boolean;
  relicCollected: boolean;
  playerInCourtyard: boolean;
  resolveCollision: (x: number, z: number) => { x: number; z: number };
  getFocusedTarget: () => GriananFocusedTarget | null;
  collectKeystone: (index: 0 | 1 | 2) => { collected: boolean; total: number };
  activateAltar: () => boolean;
  bonkNearestBoar: () => boolean;
  collectRelic: () => boolean;
  setBriefingUnlocked: (unlocked: boolean) => void;
  resetFort: () => void;
  update: (
    dt: number,
    elapsed: number,
    isMoving: boolean,
    playerInvuln: boolean,
    paused: boolean
  ) => GriananStepEvents;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

const EYE_HEIGHT = 1.62;
const PLAYER_RADIUS = 0.35;
const INNER_R = 10.4;
const OUTER_R = 12.6;
const TERRACE_TOP_Y = 1.18;

const DIALOGUES: Record<'chieftain' | 'tablet', RpgDialogue> = {
  chieftain: {
    kind: 'npc',
    speaker: 'NORTHERN CHIEFTAIN',
    lines: [
      'FÁILTE TO GRIANÁN OF AILEACH — ROYAL HILLTOP FORTRESS OF THE NORTHERN UÍ NÉILL KINGS! OUR MASONS BUILT THESE MASSIVE DRY-STONE WALLS WITHOUT A DROP OF MORTAR!',
      'MIND THE WILD BOARS PATROLLING THE COURTYARD! FIND ALL 3 OGHAM KEYSTONES AND READ THE STONE TABLET INSIDE TO UNLOCK THE AILEACH SUN BROOCH!',
    ],
  },
  tablet: {
    kind: 'tablet',
    speaker: 'CASHEL OGHAM TABLET',
    lines: [
      'THREE OGHAM KEYSTONES UNLOCK THE SUN BROOCH AT THE CENTRAL SUMMIT ALTAR.',
      'ONE RESTS ON THE TERRACE, ONE UNLOCKS VIA THE HIDDEN ALCOVE SWITCH, AND THE THIRD LIES SEALED BEHIND THE CRACKED STONE WALL — LURE A CHARGING BOAR TO SHATTER IT!',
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

/** Smooth walkable elevation for the West/North-West inner stone terrace & stairs */
function getGroundElevation(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r < 7.3 || r > INNER_R + 0.15) return 0;
  // Angle phi = atan2(x, -z): 0 = North, -PI/2 = West
  const phi = Math.atan2(x, -z);
  if (phi < -1.95 || phi > -0.45) return 0;

  let t = 1;
  if (phi < -1.55) {
    t = (phi - -1.95) / 0.4;
  } else if (phi > -0.8) {
    t = (-0.45 - phi) / 0.35;
  }
  // Gentle radial blend at inner stair lip so stepping on/off feels natural
  const radialBlend = r < 7.85 ? (r - 7.3) / 0.55 : 1;
  return Math.max(0, Math.min(1, t)) * Math.max(0, Math.min(1, radialBlend)) * TERRACE_TOP_Y;
}

export interface Grianan3DOptions {
  hazardSpeedMult?: number;
}

export function createGrianan3DWorld(
  container: HTMLElement,
  options?: Grianan3DOptions
): Grianan3DWorld {
  const hazardSpeedMult = options?.hazardSpeedMult ?? 1.0;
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
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x88bce8);
  scene.fog = new THREE.Fog(0xa6cbe3, 24, 96);

  const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 130);
  camera.rotation.order = 'YXZ';

  // Crisp bright outdoor PMREM for bronze & stonework
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.32;
  pmrem.dispose();

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures: GriananTextureLibrary = createGriananTextures(maxAniso);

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
  // BRIGHT NATURAL COASTAL DAYLIGHT
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xd9f0ff, 0x4b6e3a, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4d6, 1.55);
  sunLight.position.set(22, 34, 18);
  scene.add(sunLight);

  const altarBurstLight = new THREE.PointLight(0xffd24c, 0, 18, 1.2);
  altarBurstLight.position.set(0, 2.8, 0);
  scene.add(altarBurstLight);

  // =========================================================================
  // SHARED PBR MATERIALS
  // =========================================================================
  const dryStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.dryStone.map,
      bumpMap: textures.dryStone.bumpMap,
      bumpScale: 0.14,
      roughness: 0.9,
      metalness: 0.04,
    })
  );

  const crackedWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.crackedWall.map,
      bumpMap: textures.crackedWall.bumpMap,
      bumpScale: 0.16,
      emissive: new THREE.Color(0xffb838),
      emissiveMap: textures.crackedWall.emissiveMap,
      emissiveIntensity: 1.15,
      roughness: 0.88,
      metalness: 0.06,
    })
  );

  const flagstoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.flagstone.map,
      bumpMap: textures.flagstone.bumpMap,
      bumpScale: 0.1,
      roughness: 0.88,
      metalness: 0.04,
    })
  );

  const hillGrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.hillGrass.map,
      bumpMap: textures.hillGrass.bumpMap,
      bumpScale: 0.08,
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const stoneGateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.stoneGate.map,
      bumpMap: textures.stoneGate.bumpMap,
      bumpScale: 0.12,
      emissive: new THREE.Color(0x52dcff),
      emissiveMap: textures.stoneGate.emissiveMap,
      emissiveIntensity: 0.95,
      roughness: 0.78,
      metalness: 0.16,
    })
  );

  const tabletMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tablet.map,
      bumpMap: textures.tablet.bumpMap,
      bumpScale: 0.08,
      emissive: new THREE.Color(0xffc947),
      emissiveMap: textures.tablet.emissiveMap,
      emissiveIntensity: 0.85,
      roughness: 0.75,
      metalness: 0.08,
    })
  );

  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd99b34,
      roughness: 0.28,
      metalness: 0.88,
    })
  );

  // =========================================================================
  // 1. DONEGAL HILLTOP, DISTANT BLUE SEA LOUGHS & DRIFTING CLOUDS
  // =========================================================================
  // Green hilltop summit plateau
  const hilltopMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(18.5, 34, 8.2, 36)),
    hillGrassMat
  );
  hilltopMesh.position.y = -4.1;
  scene.add(hilltopMesh);

  // Distant blue sea loughs (Lough Swilly to West, Lough Foyle to East)
  const seaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b6fa8,
      roughness: 0.34,
      metalness: 0.22,
    })
  );
  const seaPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(240, 240)), seaMat);
  seaPlane.rotation.x = -Math.PI / 2;
  seaPlane.position.y = -8.0;
  scene.add(seaPlane);

  // Distant green Donegal hills & Inishowen headlands framing the two sea loughs
  const distantHillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x456e52,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  const headlandSpecs: Array<[number, number, number, number, number]> = [
    [-46, -5.5, -34, 24, 10], // Fanad / Lough Swilly West shore
    [-54, -6.0, 14, 22, 8],
    [0, -5.0, -58, 28, 12], // Inishowen ridge between Swilly & Foyle
    [50, -5.5, -30, 24, 10], // Lough Foyle East shore
    [52, -6.0, 20, 20, 8],
    [-22, -6.2, 54, 26, 9],
    [28, -6.2, 52, 24, 9],
  ];
  for (const [hx, hy, hz, hr, hh] of headlandSpecs) {
    const mound = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(hr, hh, 10)), distantHillMat);
    mound.position.set(hx, hy + hh * 0.35, hz);
    scene.add(mound);
  }

  // Drifting white coastal clouds in the bright sky
  const cloudMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0.86,
    })
  );
  const cloudGroups: Array<{ group: THREE.Group; speed: number }> = [];
  const cloudPuffGeo = trackGeo(new THREE.BoxGeometry(5.5, 1.8, 3.8));
  for (let i = 0; i < 10; i++) {
    const cg = new THREE.Group();
    const angle = (i / 10) * Math.PI * 2;
    const dist = 32 + (i % 3) * 14;
    cg.position.set(Math.cos(angle) * dist, 20 + (i % 4) * 3.2, Math.sin(angle) * dist);
    const main = new THREE.Mesh(cloudPuffGeo, cloudMat);
    cg.add(main);
    const side1 = new THREE.Mesh(cloudPuffGeo, cloudMat);
    side1.scale.set(0.7, 0.85, 0.8);
    side1.position.set(3.2, -0.25, 0.4);
    cg.add(side1);
    const side2 = new THREE.Mesh(cloudPuffGeo, cloudMat);
    side2.scale.set(0.65, 0.75, 0.85);
    side2.position.set(-3.0, -0.35, -0.4);
    cg.add(side2);
    scene.add(cg);
    cloudGroups.push({ group: cg, speed: 0.55 + (i % 3) * 0.25 });
  }

  // =========================================================================
  // 2. MONUMENTAL CIRCULAR DRY-STONE CASHEL WALL & WIDE LINTEL DOORWAY
  // =========================================================================
  const WALL_H = 4.6;
  const WALL_MID_R = (INNER_R + OUTER_R) * 0.5;
  const WALL_THICK = OUTER_R - INNER_R;
  const SEGMENTS = 36;

  for (let i = 0; i < SEGMENTS; i++) {
    const a = (i / SEGMENTS) * Math.PI * 2;
    const cx = Math.sin(a) * WALL_MID_R;
    const cz = Math.cos(a) * WALL_MID_R;

    // Leave crisp openings for South Doorway, North Cracked Niche, East Alcove & East Gate Niche
    const isSouthDoor = cz > 9.0 && Math.abs(cx) < 2.0;
    const isNorthNiche = cz < -9.0 && Math.abs(cx) < 2.0;
    const isEastAlcove = cx > 9.0 && cz > 1.3 && cz < 4.5;
    const isEastGateNiche = cx > 9.0 && cz < -1.3 && cz > -4.5;

    if (isSouthDoor || isNorthNiche || isEastAlcove || isEastGateNiche) {
      // Heavy overhead dry-stone lintel above doorway / alcoves so the ringfort silhouette stays continuous!
      const lintelH = 1.65;
      const lintel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.45, lintelH, WALL_THICK + 0.25)),
        dryStoneMat
      );
      lintel.position.set(cx, WALL_H - lintelH * 0.5, cz);
      lintel.lookAt(0, WALL_H - lintelH * 0.5, 0);
      scene.add(lintel);
      continue;
    }

    const seg = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.35, WALL_H, WALL_THICK + 0.2)),
      dryStoneMat
    );
    seg.position.set(cx, WALL_H * 0.5, cz);
    seg.lookAt(0, WALL_H * 0.5, 0);
    scene.add(seg);
  }

  // Flagstone entrance threshold through South Lintel Doorway
  const entryPath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.08, 7.6)), flagstoneMat);
  entryPath.position.set(0, 0.04, 11.4);
  scene.add(entryPath);

  // Courtyard radial flagstone paths connecting Entrance, Summit Altar, Alcove, Gate & Cracked Wall
  const nsPath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.06, 18.6)), flagstoneMat);
  nsPath.position.set(0, 0.03, 0);
  scene.add(nsPath);
  const ewPath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.06, 2.2)), flagstoneMat);
  ewPath.position.set(4.8, 0.03, 2.9);
  scene.add(ewPath);
  const nePath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.06, 2.2)), flagstoneMat);
  nePath.position.set(4.8, 0.03, -3.0);
  scene.add(nePath);

  // =========================================================================
  // 3. WALKABLE STEPPED INNER STONE TERRACE (West/North-West Arc -> Keystone 1)
  // =========================================================================
  const TERRACE_SEGMENTS = 14;
  for (let i = 0; i < TERRACE_SEGMENTS; i++) {
    const u = (i + 0.5) / TERRACE_SEGMENTS;
    const phi = -1.95 + u * (-0.45 - -1.95);
    const sx = Math.sin(phi) * 8.95;
    const sz = -Math.cos(phi) * 8.95;
    const h = Math.max(0.22, getGroundElevation(sx, sz));
    const stepBlock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.45, h, 3.0)),
      flagstoneMat
    );
    stepBlock.position.set(sx, h * 0.5, sz);
    stepBlock.lookAt(0, h * 0.5, 0);
    scene.add(stepBlock);
  }

  // Decorative second lower terraced bench along South-West inner wall for authentic cashel look
  for (let i = 0; i < 5; i++) {
    const phi = -2.65 + (i / 4) * 0.5;
    const bx = Math.sin(phi) * 9.6;
    const bz = -Math.cos(phi) * 9.6;
    const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.72, 1.35)), dryStoneMat);
    bench.position.set(bx, 0.36, bz);
    bench.lookAt(0, 0.36, 0);
    scene.add(bench);
  }

  // =========================================================================
  // 4. SHADOWED MURAL ALCOVE (PRESSURE PLATE) + GATED NICHE (KEYSTONE 2)
  // =========================================================================
  // East-South Shadowed Mural Alcove enclosure (x = 9.5..12.4, z = 1.6..4.2)
  const alcoveBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 3.2, 3.4)), dryStoneMat);
  alcoveBack.position.set(12.2, 1.6, 2.9);
  scene.add(alcoveBack);
  const alcoveFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.08, 2.8)), flagstoneMat);
  alcoveFloor.position.set(10.5, 0.04, 2.9);
  scene.add(alcoveFloor);
  const alcoveRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.5, 3.2)), dryStoneMat);
  alcoveRoof.position.set(10.6, 2.85, 2.9);
  scene.add(alcoveRoof);

  // Subtle warm torch light inside shadowed alcove so pressure plate beckons clearly
  const alcoveLight = new THREE.PointLight(0x52dcff, 2.8, 7.5, 1.6);
  alcoveLight.position.set(10.4, 2.1, 2.9);
  scene.add(alcoveLight);

  // Glowing Floor Pressure Plate inside Alcove
  const plateMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.pressurePlate,
      color: 0x62ecff,
    })
  );
  const plateMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 0.14, 1.55)), plateMat);
  plateMesh.position.set(10.35, 0.09, 2.9);
  scene.add(plateMesh);

  // East-North Gated Niche (x = 9.5..12.4, z = -4.3..-1.7)
  const gateNicheBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 3.2, 3.4)), dryStoneMat);
  gateNicheBack.position.set(12.2, 1.6, -3.0);
  scene.add(gateNicheBack);
  const gateNicheFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.08, 2.8)), flagstoneMat);
  gateNicheFloor.position.set(10.5, 0.04, -3.0);
  scene.add(gateNicheFloor);
  const gateNicheRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.5, 3.2)), dryStoneMat);
  gateNicheRoof.position.set(10.6, 2.85, -3.0);
  scene.add(gateNicheRoof);

  // Heavy Sliding Stone Gate across East-North Niche (slides up when alcove plate is stepped on!)
  const stoneGateMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 2.65, 2.55)), stoneGateMat);
  stoneGateMesh.position.set(9.45, 1.32, -3.0);
  scene.add(stoneGateMesh);

  // =========================================================================
  // 5. NORTH CRACKED STONE WALL NICHE (SHATTERED BY CHARGING BOAR -> KEYSTONE 3)
  // =========================================================================
  const northBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 3.2, 0.9)), dryStoneMat);
  northBack.position.set(0, 1.6, -12.3);
  scene.add(northBack);
  const northFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.08, 3.4)), flagstoneMat);
  northFloor.position.set(0, 0.04, -10.5);
  scene.add(northFloor);
  const northRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.5, 3.4)), dryStoneMat);
  northRoof.position.set(0, 2.85, -10.6);
  scene.add(northRoof);

  const crackedWallMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.15, 2.7, 0.55)),
    crackedWallMat
  );
  crackedWallMesh.position.set(0, 1.35, -9.55);
  scene.add(crackedWallMesh);

  const crackLight = new THREE.PointLight(0xffb838, 2.4, 6.5, 1.6);
  crackLight.position.set(0, 1.4, -8.8);
  scene.add(crackLight);

  // =========================================================================
  // 6. CENTRAL CARVED SUMMIT ALTAR + SPINNING 3D AILEACH SUN BROOCH RELIC
  // =========================================================================
  const circleColliders: ColliderCircle[] = [];

  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0, 0);

  const altarStep = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 2.15, 0.24, 14)), flagstoneMat);
  altarStep.position.y = 0.12;
  altarGroup.add(altarStep);

  const altarPed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.15, 0.92, 10)), dryStoneMat);
  altarPed.position.y = 0.66;
  altarGroup.add(altarPed);

  const altarTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.12, 0.18, 14)), bronzeMat);
  altarTop.position.y = 1.16;
  altarGroup.add(altarTop);

  // 3 Keystone socket gems on top of the Summit Altar (glow gold as each keystone is placed!)
  const socketMats: THREE.MeshStandardMaterial[] = [];
  const socketGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.34, 0.12));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const sm = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x454b57,
        emissive: new THREE.Color(0xffc83d),
        emissiveIntensity: 0.0,
        roughness: 0.45,
        metalness: 0.3,
      })
    );
    socketMats.push(sm);
    const sock = new THREE.Mesh(socketGeo, sm);
    sock.position.set(Math.cos(a) * 0.66, 1.38, Math.sin(a) * 0.66);
    sock.lookAt(0, 1.38, 0);
    altarGroup.add(sock);
  }
  scene.add(altarGroup);
  circleColliders.push({ x: 0, z: 0, r: 1.48 });

  // Spinning 3D "Aileach Sun Brooch" Relic above Summit Altar
  const relicGroup = new THREE.Group();
  relicGroup.position.set(0, 1.65, 0);
  relicGroup.visible = false;

  const broochRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: new THREE.Color(0xe68814),
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.94,
    })
  );
  // Penannular Celtic ring brooch (open ring with flared terminals + pin + amber cabochon)
  const broochRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.42, 0.085, 10, 28, Math.PI * 1.78)),
    broochRingMat
  );
  broochRing.rotation.z = 0.35;
  relicGroup.add(broochRing);

  const broochPin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.03, 0.015, 1.05, 8)),
    broochRingMat
  );
  broochPin.rotation.z = -Math.PI / 4;
  relicGroup.add(broochPin);

  const amberGemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff8c1a,
      emissive: new THREE.Color(0xff5e00),
      emissiveIntensity: 1.2,
      roughness: 0.15,
      metalness: 0.25,
    })
  );
  const amberGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.15, 0)), amberGemMat);
  amberGem.position.set(0.28, -0.22, 0.06);
  relicGroup.add(amberGem);

  const relicLight = new THREE.PointLight(0xffd252, 6.0, 10.0, 1.4);
  relicGroup.add(relicLight);
  scene.add(relicGroup);

  // =========================================================================
  // 7. NORTHERN CHIEFTAIN NPC & MOSSY CARVED STONE TABLET
  // =========================================================================
  const chieftainMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.chieftainSprite,
      transparent: true,
      alphaTest: 0.08,
    })
  );
  const chieftainSprite = new THREE.Sprite(chieftainMat);
  chieftainSprite.scale.set(1.55, 2.05, 1);
  chieftainSprite.position.set(-2.55, 1.02, 13.8);
  scene.add(chieftainSprite);
  circleColliders.push({ x: -2.55, z: 13.8, r: 0.55 });

  // Mossy Carved Stone Tablet cleanly inside courtyard (right of entrance)
  const tabletGroup = new THREE.Group();
  tabletGroup.position.set(2.85, 0, 7.25);
  tabletGroup.rotation.y = -0.52;
  const tabBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.22, 0.34)), dryStoneMat);
  tabBase.position.y = 0.11;
  tabletGroup.add(tabBase);
  const tabBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 1.22, 0.16)), tabletMat);
  tabBody.position.y = 0.82;
  tabletGroup.add(tabBody);
  scene.add(tabletGroup);
  circleColliders.push({ x: 2.85, z: 7.25, r: 0.45 });

  // Pulsing golden STEP 1 beacon above the Northern Chieftain + shimmering golden seal across fort gateway
  const briefingVisual = createBriefingVisual3D({
    beaconPos: { x: -2.55, y: 0, z: 13.8 },
    sealPos: { x: 0, y: 1.5, z: 10.35, width: 2.8, height: 2.8 },
  });
  scene.add(briefingVisual.group);

  // =========================================================================
  // 8. THREE GLOWING OGHAM KEYSTONES
  // =========================================================================
  interface KeystoneNode {
    index: 0 | 1 | 2;
    label: string;
    x: number;
    y: number;
    z: number;
    collected: boolean;
    group: THREE.Group;
    sprite: THREE.Sprite;
  }

  const ks1X = Math.sin(-1.18) * 8.95;
  const ks1Z = -Math.cos(-1.18) * 8.95;
  const keystoneCoords: Array<{ index: 0 | 1 | 2; label: string; x: number; y: number; z: number }> = [
    { index: 0, label: 'TERRACE OGHAM KEYSTONE', x: ks1X, y: TERRACE_TOP_Y + 0.65, z: ks1Z },
    { index: 1, label: 'GATED NICHE KEYSTONE', x: 10.65, y: 0.85, z: -3.0 },
    { index: 2, label: 'CRACKED WALL KEYSTONE', x: 0, y: 0.85, z: -10.85 },
  ];

  const keystones: KeystoneNode[] = [];
  const ksGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.56, 0.14));
  const ksMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8c4db,
      emissive: new THREE.Color(0xffc83d),
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.3,
    })
  );
  const ksBeamGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.38, 3.6, 10, 1, true));
  const ksBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  for (const cfg of keystoneCoords) {
    const kg = new THREE.Group();
    kg.position.set(cfg.x, cfg.y, cfg.z);

    const mesh = new THREE.Mesh(ksGeo, ksMat);
    kg.add(mesh);

    const beam = new THREE.Mesh(ksBeamGeo, ksBeamMat);
    beam.position.y = 1.4;
    kg.add(beam);

    const spMat = trackMat(
      new THREE.SpriteMaterial({
        map: textures.keystoneSprite,
        transparent: true,
        alphaTest: 0.05,
      })
    );
    const sp = new THREE.Sprite(spMat);
    sp.scale.set(0.85, 0.85, 1);
    sp.position.y = 0.55;
    kg.add(sp);

    scene.add(kg);
    keystones.push({
      index: cfg.index,
      label: cfg.label,
      x: cfg.x,
      y: cfg.y,
      z: cfg.z,
      collected: false,
      group: kg,
      sprite: sp,
    });
  }

  // =========================================================================
  // 9. TWO PATROLLING & CHARGING WILD BOARS (THREE.Sprite)
  // =========================================================================
  const boars: BoarEntity[] = [];
  const boarStarts: Array<{ x: number; z: number; homeAngle: number }> = [
    { x: -3.5, z: -2.8, homeAngle: 0.5 },
    { x: 3.8, z: 2.2, homeAngle: 3.6 },
  ];

  boarStarts.forEach((st, idx) => {
    const mat = trackMat(
      new THREE.SpriteMaterial({
        map: textures.boarPatrol,
        transparent: true,
        alphaTest: 0.08,
      })
    );
    const sp = new THREE.Sprite(mat);
    sp.scale.set(1.75, 1.38, 1);
    sp.position.set(st.x, 0.72, st.z);
    scene.add(sp);
    boars.push({
      index: idx,
      x: st.x,
      z: st.z,
      homeAngle: st.homeAngle,
      state: 'patrol',
      timer: 0,
      cooldown: 1.5 + idx * 1.1,
      dirX: 0,
      dirZ: -1,
      sprite: sp,
      mat,
    });
  });

  // Flying stone rubble chunks & pixel dust bursts
  const rubbleChunks: RubbleChunk[] = [];
  const dustParticles: DustParticle[] = [];
  const rubbleGeo = trackGeo(new THREE.DodecahedronGeometry(0.28, 0));

  const spawnDustBurst = (cx: number, cy: number, cz: number, count: number, spread = 0.8) => {
    for (let i = 0; i < count; i++) {
      const mat = trackMat(
        new THREE.SpriteMaterial({
          map: textures.dustPuff,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
        })
      );
      const sp = new THREE.Sprite(mat);
      const sc = 0.45 + Math.random() * 0.5;
      sp.scale.set(sc, sc, 1);
      sp.position.set(
        cx + (Math.random() - 0.5) * spread,
        cy + (Math.random() - 0.3) * spread * 0.6,
        cz + (Math.random() - 0.5) * spread
      );
      scene.add(sp);
      const maxLife = 0.6 + Math.random() * 0.55;
      dustParticles.push({
        sprite: sp,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 0.9 + Math.random() * 1.3,
        vz: (Math.random() - 0.5) * 2.2,
        life: maxLife,
        maxLife,
      });
    }
  };

  const spawnRubbleBurst = (cx: number, cy: number, cz: number) => {
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(rubbleGeo, dryStoneMat);
      m.position.set(
        cx + (Math.random() - 0.5) * 2.2,
        cy + (Math.random() - 0.4) * 1.6,
        cz + (Math.random() - 0.5) * 0.6
      );
      const sc = 0.6 + Math.random() * 0.9;
      m.scale.set(sc, sc * 0.8, sc);
      scene.add(m);
      rubbleChunks.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 5.2,
        vy: 2.2 + Math.random() * 4.2,
        vz: (Math.random() - 0.3) * 4.6,
        rx: (Math.random() - 0.5) * 7,
        ry: (Math.random() - 0.5) * 7,
        life: 1.4 + Math.random() * 0.6,
      });
    }
    spawnDustBurst(cx, cy, cz, 16, 2.2);
  };

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // =========================================================================
  // GAMEPLAY STATE & SMOOTH 0.35-RADIUS COLLISION
  // =========================================================================
  const player = {
    x: 0.0,
    z: 16.2,
    yaw: 0.0,
    pitch: -0.02,
    bobPhase: 0.0,
  };

  let gateOpened = false;
  let gateOpenProgress = 0;
  let wallShattered = false;
  let altarActivated = false;
  let relicCollected = false;
  let altarFlash = 0;
  let relicRiseY = 1.45;

  const getCollectedCount = () => keystones.filter((k) => k.collected).length;

  const resolveCollision = (rawX: number, rawZ: number) => {
    let x = rawX;
    let z = rawZ;

    for (let pass = 0; pass < 3; pass++) {
      // Keep on green Donegal hilltop summit outside the cashel
      const rAll = Math.hypot(x, z);
      if (rAll > 17.5) {
        const s = 17.5 / rAll;
        x *= s;
        z *= s;
      }

      // Check our 4 intentional cutouts through the circular dry-stone wall
      const inSouthDoor = z > 8.4 && Math.abs(x) < 1.32;
      const inEastAlcove = x > 8.2 && x < 11.45 && z > 1.95 && z < 3.85;
      const inEastNiche = gateOpened && x > 8.2 && x < 11.45 && z > -3.85 && z < -1.95;
      const inNorthNiche = wallShattered && Math.abs(x) < 1.25 && z < -8.2 && z > -11.45;

      if (!inSouthDoor && !inEastAlcove && !inEastNiche && !inNorthNiche) {
        const r = Math.hypot(x, z);
        const innerLim = INNER_R - PLAYER_RADIUS;
        const outerLim = OUTER_R + PLAYER_RADIUS;
        if (r > innerLim && r < outerLim) {
          const targetR = r < WALL_MID_R ? innerLim : outerLim;
          const s = targetR / Math.max(0.001, r);
          x *= s;
          z *= s;
        }
      }

      // If inside East Alcove, clamp neatly to alcove back & side walls
      if (inEastAlcove) {
        x = Math.min(11.35, x);
        z = Math.max(2.05, Math.min(3.75, z));
      }
      // If inside East Gated Niche, clamp neatly
      if (inEastNiche) {
        x = Math.min(11.35, x);
        z = Math.max(-3.75, Math.min(-2.05, z));
      }
      // If inside North Shattered Niche, clamp neatly
      if (inNorthNiche) {
        z = Math.max(-11.35, z);
        x = Math.max(-1.18, Math.min(1.18, x));
      }

      // Solid circular obstacles (Summit Altar, Chieftain, Tablet)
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
    }

    return { x, z };
  };

  const getFocusedTarget = (): GriananFocusedTarget | null => {
    camera.getWorldDirection(_camForward);
    const py = getGroundElevation(player.x, player.z) + EYE_HEIGHT;

    // 1. Spinning 3D Aileach Sun Brooch Relic
    if (altarActivated && !relicCollected) {
      const dist = Math.hypot(0 - player.x, 0 - player.z);
      if (dist <= 3.5) {
        _toTarget.set(-player.x, relicRiseY - py, -player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.42 || dist < 2.3) {
          return {
            kind: 'relic',
            id: 'aileach_sun_brooch',
            label: 'AILEACH SUN BROOCH RELIC',
            buttonText: 'COLLECT',
          };
        }
      }
    }

    // 2. Central Summit Altar when all 3 Ogham Keystones are collected!
    if (getCollectedCount() === 3 && !altarActivated) {
      const dist = Math.hypot(0 - player.x, 0 - player.z);
      if (dist <= 3.4) {
        _toTarget.set(-player.x, 1.25 - py, -player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.46 || dist < 2.2) {
          return {
            kind: 'altar',
            id: 'summit_altar',
            label: 'SUMMIT ALTAR (PLACE 3 KEYSTONES)',
            buttonText: 'ACTIVATE!',
          };
        }
      }
    }

    let bestScore = -1;
    let best: GriananFocusedTarget | null = null;

    // 3. The 3 Glowing Ogham Keystones
    for (const ks of keystones) {
      if (ks.collected) continue;
      if (ks.index === 1 && !gateOpened) continue;
      if (ks.index === 2 && !wallShattered) continue;
      const dist = Math.hypot(ks.x - player.x, ks.z - player.z);
      if (dist <= 3.2) {
        _toTarget.set(ks.x - player.x, ks.y - py, ks.z - player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.48 || dist < 1.9) {
          const score = dot * 2.4 - dist * 0.2;
          if (score > bestScore) {
            bestScore = score;
            best = {
              kind: 'keystone',
              id: `keystone_${ks.index}`,
              label: ks.label,
              buttonText: 'TAKE',
              keystoneIndex: ks.index,
            };
          }
        }
      }
    }

    // 4. Northern Chieftain NPC & Mossy Stone Tablet
    const loreObjs: Array<{
      kind: 'npc' | 'tablet';
      id: string;
      label: string;
      buttonText: string;
      x: number;
      y: number;
      z: number;
      dialogue: RpgDialogue;
    }> = [
      {
        kind: 'npc',
        id: 'chieftain',
        label: 'NORTHERN CHIEFTAIN',
        buttonText: 'TALK',
        x: -2.55,
        y: 1.35,
        z: 13.8,
        dialogue: DIALOGUES.chieftain,
      },
      {
        kind: 'tablet',
        id: 'tablet',
        label: 'CASHEL OGHAM TABLET',
        buttonText: 'READ',
        x: 2.85,
        y: 0.95,
        z: 7.25,
        dialogue: DIALOGUES.tablet,
      },
    ];
    for (const obj of loreObjs) {
      const dist = Math.hypot(obj.x - player.x, obj.z - player.z);
      if (dist <= 3.4) {
        _toTarget.set(obj.x - player.x, obj.y - py, obj.z - player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.5 || dist < 1.85) {
          const score = dot * 2.0 - dist * 0.22;
          if (score > bestScore) {
            bestScore = score;
            best = {
              kind: obj.kind,
              id: obj.id,
              label: obj.label,
              buttonText: obj.buttonText,
              dialogue: obj.dialogue,
            };
          }
        }
      }
    }

    // 5. Wild Boars in staff bonk range
    for (const boar of boars) {
      const dist = Math.hypot(boar.x - player.x, boar.z - player.z);
      if (dist <= 3.8) {
        _toTarget.set(boar.x - player.x, 0.8 - py, boar.z - player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.45 || dist < 2.2) {
          const score = dot * 1.9 - dist * 0.22 + (boar.state === 'stunned' ? 0.4 : 0);
          if (score > bestScore) {
            bestScore = score;
            best = {
              kind: 'boar',
              id: `boar_${boar.index}`,
              label: boar.state === 'stunned' ? 'STUNNED WILD BOAR' : 'WILD BOAR',
              buttonText: 'BONK!',
              boarIndex: boar.index,
            };
          }
        }
      }
    }

    return best;
  };

  const collectKeystone = (index: 0 | 1 | 2) => {
    const ks = keystones[index];
    if (!ks || ks.collected) return { collected: false, total: getCollectedCount() };
    ks.collected = true;
    ks.group.visible = false;
    // Light up corresponding keystone socket on the central Summit Altar!
    socketMats[index].color.setHex(0xffe066);
    socketMats[index].emissiveIntensity = 1.25;
    spawnDustBurst(ks.x, ks.y, ks.z, 8, 0.7);
    return { collected: true, total: getCollectedCount() };
  };

  const activateAltar = () => {
    if (getCollectedCount() < 3 || altarActivated) return false;
    altarActivated = true;
    altarFlash = 34.0;
    relicGroup.visible = true;
    relicRiseY = 1.45;
    spawnDustBurst(0, 1.6, 0, 16, 1.6);
    return true;
  };

  const bonkNearestBoar = () => {
    camera.getWorldDirection(_camForward);
    let hitAny = false;
    for (const boar of boars) {
      const dx = boar.x - player.x;
      const dz = boar.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 4.1) {
        const len = Math.max(0.01, dist);
        const dot = _camForward.x * (dx / len) + _camForward.z * (dz / len);
        if (dot > 0.35 || dist < 2.2) {
          // Knock boar backwards and stun it cleanly!
          const pushX = boar.x + (dx / len) * 2.5;
          const pushZ = boar.z + (dz / len) * 2.5;
          const pr = Math.hypot(pushX, pushZ);
          if (pr < 8.8) {
            boar.x = pushX;
            boar.z = pushZ;
          }
          boar.state = 'stunned';
          boar.timer = 2.8;
          boar.cooldown = 2.6;
          spawnDustBurst(boar.x, 0.85, boar.z, 8, 0.9);
          hitAny = true;
        }
      }
    }
    return hitAny;
  };

  const collectRelic = () => {
    if (!altarActivated || relicCollected) return false;
    relicCollected = true;
    relicGroup.visible = false;
    return true;
  };

  const resetFort = () => {
    gateOpened = false;
    gateOpenProgress = 0;
    stoneGateMesh.position.y = 1.32;
    plateMesh.position.y = 0.09;
    plateMat.color.setHex(0x62ecff);
    alcoveLight.color.setHex(0x52dcff);

    wallShattered = false;
    crackedWallMesh.visible = true;
    crackLight.intensity = 2.4;

    altarActivated = false;
    relicCollected = false;
    altarFlash = 0;
    altarBurstLight.intensity = 0;
    relicGroup.visible = false;

    for (let i = 0; i < keystones.length; i++) {
      keystones[i].collected = false;
      keystones[i].group.visible = true;
      socketMats[i].color.setHex(0x454b57);
      socketMats[i].emissiveIntensity = 0;
    }

    boars.forEach((b, idx) => {
      b.x = boarStarts[idx].x;
      b.z = boarStarts[idx].z;
      b.state = 'patrol';
      b.timer = 0;
      b.cooldown = 1.5 + idx * 1.0;
      b.sprite.position.set(b.x, 0.72, b.z);
      b.mat.map = textures.boarPatrol;
      b.mat.color.setHex(0xffffff);
    });

    player.x = 0.0;
    player.z = 16.2;
    player.yaw = 0.0;
    player.pitch = -0.02;
    player.bobPhase = 0;
    briefingVisual.setUnlocked(false);
  };

  const update = (
    dt: number,
    elapsed: number,
    isMoving: boolean,
    playerInvuln: boolean,
    paused: boolean
  ): GriananStepEvents => {
    const events: GriananStepEvents = {
      playerHit: false,
      plateTriggered: false,
      wallShattered: false,
      boarGrunt: false,
      boarBonked: false,
    };

    // 1. Camera elevation (smoothly climbs West terrace stairs!) & head bob
    if (isMoving) {
      player.bobPhase += dt * 9.5;
    } else {
      player.bobPhase = THREE.MathUtils.damp(
        player.bobPhase,
        Math.round(player.bobPhase / Math.PI) * Math.PI,
        6,
        dt
      );
    }
    const bobOffset = isMoving ? Math.sin(player.bobPhase) * 0.04 : 0;
    const groundY = getGroundElevation(player.x, player.z);
    camera.position.set(player.x, groundY + EYE_HEIGHT + bobOffset, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    // 2. Drifting sky clouds, Chieftain idle bob & glowing props
    for (const cl of cloudGroups) {
      cl.group.position.x += cl.speed * dt;
      if (cl.group.position.x > 65) cl.group.position.x = -65;
    }
    chieftainSprite.position.y = 1.02 + Math.sin(elapsed * 2.8) * 0.025;
    crackedWallMat.emissiveIntensity = 0.95 + Math.sin(elapsed * 3.8) * 0.35;
    tabletMat.emissiveIntensity = 0.78 + Math.sin(elapsed * 2.4) * 0.2;

    for (let i = 0; i < keystones.length; i++) {
      const ks = keystones[i];
      if (ks.collected) continue;
      ks.group.children[0].rotation.y += dt * 1.1;
      ks.sprite.position.y = 0.56 + Math.sin(elapsed * 3.1 + i * 1.4) * 0.07;
    }

    // 3. Shadowed Mural Alcove Floor Pressure Plate -> Opens Stone Gate!
    if (!gateOpened && !paused) {
      if (Math.hypot(player.x - 10.35, player.z - 2.9) < 1.18) {
        gateOpened = true;
        plateMesh.position.y = 0.02;
        plateMat.color.setHex(0xffe066);
        alcoveLight.color.setHex(0xffc947);
        spawnDustBurst(9.45, 0.4, -3.0, 10, 1.4);
        events.plateTriggered = true;
      }
    }
    if (gateOpened && gateOpenProgress < 1) {
      gateOpenProgress = Math.min(1, gateOpenProgress + dt * 1.15);
      stoneGateMesh.position.y = 1.32 + gateOpenProgress * 2.65;
    }

    // 4. Golden Summit Altar burst & spinning 3D Aileach Sun Brooch Relic
    if (altarFlash > 0.1) {
      altarFlash = THREE.MathUtils.damp(altarFlash, 0, 2.2, dt);
    }
    altarBurstLight.intensity = altarActivated ? 4.2 + altarFlash : 0;

    if (altarActivated && !relicCollected) {
      relicRiseY = THREE.MathUtils.damp(relicRiseY, 2.02, 2.6, dt);
      relicGroup.position.y = relicRiseY + Math.sin(elapsed * 3.2) * 0.07;
      relicGroup.rotation.y += dt * 1.6;
    }

    // 5. Two Wild Boars AI (Patrol -> Red Telegraph & Grunt -> Straight Charge -> Smash Cracked Wall!)
    const playerInCourtyard = Math.hypot(player.x, player.z) < INNER_R - 0.5 && groundY < 0.45;

    if (!paused) {
      for (const boar of boars) {
        if (boar.cooldown > 0) boar.cooldown = Math.max(0, boar.cooldown - dt);

        if (boar.state === 'patrol') {
          boar.homeAngle += dt * (boar.index === 0 ? 0.55 : -0.52) * hazardSpeedMult;
          const targetR = boar.index === 0 ? 4.8 : 5.4;
          const tx = Math.cos(boar.homeAngle) * targetR;
          const tz = Math.sin(boar.homeAngle) * targetR;
          const dx = tx - boar.x;
          const dz = tz - boar.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.05) {
            const step = Math.min(d, 2.2 * hazardSpeedMult * dt);
            boar.x += (dx / d) * step;
            boar.z += (dz / d) * step;
          }
          boar.mat.map = textures.boarPatrol;
          boar.mat.color.setHex(0xffffff);
          boar.sprite.position.set(boar.x, 0.72 + Math.abs(Math.sin(elapsed * 7 + boar.index)) * 0.05, boar.z);

          // Notice nearby player in courtyard -> paw ground & telegraph!
          const distP = Math.hypot(player.x - boar.x, player.z - boar.z);
          if (playerInCourtyard && distP < 6.8 && boar.cooldown <= 0 && !altarActivated) {
            boar.state = 'telegraph';
            boar.timer = 0.78;
            const len = Math.max(0.01, distP);
            boar.dirX = (player.x - boar.x) / len;
            boar.dirZ = (player.z - boar.z) / len;
            events.boarGrunt = true;
          }
        } else if (boar.state === 'telegraph') {
          boar.timer -= dt;
          boar.mat.map = textures.boarTelegraph;
          const flash = Math.floor(boar.timer * 18) % 2 === 0;
          boar.mat.color.setHex(flash ? 0xff7766 : 0xffffff);
          boar.sprite.position.set(
            boar.x + Math.sin(elapsed * 45) * 0.05,
            0.72 + Math.abs(Math.sin(elapsed * 22)) * 0.08,
            boar.z
          );
          if (boar.timer <= 0) {
            boar.state = 'charge';
            boar.timer = 2.0;
          }
        } else if (boar.state === 'charge') {
          boar.timer -= dt;
          const speed = 7.6 * hazardSpeedMult;
          boar.x += boar.dirX * speed * dt;
          boar.z += boar.dirZ * speed * dt;
          boar.mat.map = textures.boarTelegraph;
          boar.mat.color.setHex(0xffffff);
          boar.sprite.position.set(boar.x, 0.72 + Math.abs(Math.sin(elapsed * 18)) * 0.09, boar.z);

          // Check straight-line smash into the NORTH CRACKED STONE WALL!
          if (!wallShattered && Math.abs(boar.x) < 2.35 && boar.z < -8.25) {
            wallShattered = true;
            crackedWallMesh.visible = false;
            crackLight.intensity = 0;
            spawnRubbleBurst(0, 1.35, -9.55);
            boar.z = -8.1;
            boar.state = 'stunned';
            boar.timer = 3.8;
            boar.cooldown = 3.2;
            events.wallShattered = true;
            events.boarBonked = true;
            continue;
          }

          // Check hit against player
          if (!playerInvuln && Math.hypot(boar.x - player.x, boar.z - player.z) < 0.96 && groundY < 0.5) {
            events.playerHit = true;
            boar.state = 'patrol';
            boar.cooldown = 2.4;
            continue;
          }

          // Check bonk against Summit Altar or circular dry-stone wall
          const rNow = Math.hypot(boar.x, boar.z);
          if (rNow > INNER_R - 1.15 || rNow < 1.95 || boar.timer <= 0) {
            if (rNow > INNER_R - 1.15) {
              const s = (INNER_R - 1.2) / rNow;
              boar.x *= s;
              boar.z *= s;
            } else if (rNow < 1.95) {
              const s = 2.0 / Math.max(0.01, rNow);
              boar.x *= s;
              boar.z *= s;
            }
            boar.state = 'stunned';
            boar.timer = 3.0;
            boar.cooldown = 2.8;
            spawnDustBurst(boar.x, 0.75, boar.z, 7, 0.8);
            events.boarBonked = true;
          }
        } else if (boar.state === 'stunned') {
          boar.timer -= dt;
          boar.mat.map = textures.boarStunned;
          boar.mat.color.setHex(0xffffff);
          boar.sprite.position.set(boar.x + Math.sin(elapsed * 14) * 0.04, 0.72, boar.z);
          if (boar.timer <= 0) {
            boar.state = 'patrol';
          }
        }
      }
    }

    // 6. Update flying stone rubble chunks & pixel dust bursts
    for (let i = rubbleChunks.length - 1; i >= 0; i--) {
      const c = rubbleChunks[i];
      c.life -= dt;
      c.vy -= 11.5 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y = Math.max(0.16, c.mesh.position.y + c.vy * dt);
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += c.rx * dt;
      c.mesh.rotation.y += c.ry * dt;
      if (c.life <= 0) {
        scene.remove(c.mesh);
        rubbleChunks.splice(i, 1);
      }
    }

    for (let i = dustParticles.length - 1; i >= 0; i--) {
      const p = dustParticles[i];
      p.life -= dt;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.opacity = Math.max(0, (p.life / p.maxLife) * 0.85);
      if (p.life <= 0) {
        scene.remove(p.sprite);
        dustParticles.splice(i, 1);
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
    for (const c of rubbleChunks) scene.remove(c.mesh);
    rubbleChunks.length = 0;
    for (const p of dustParticles) scene.remove(p.sprite);
    dustParticles.length = 0;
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
    get collectedKeystones() {
      return getCollectedCount();
    },
    get gateOpened() {
      return gateOpened;
    },
    get wallShattered() {
      return wallShattered;
    },
    get altarActivated() {
      return altarActivated;
    },
    get relicCollected() {
      return relicCollected;
    },
    get playerInCourtyard() {
      return Math.hypot(player.x, player.z) < INNER_R;
    },
    resolveCollision,
    getFocusedTarget,
    collectKeystone,
    activateAltar,
    bonkNearestBoar,
    collectRelic,
    setBriefingUnlocked: briefingVisual.setUnlocked,
    resetFort,
    update,
    resize,
    dispose,
  };
}
