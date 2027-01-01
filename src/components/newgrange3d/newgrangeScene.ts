import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RpgDialogue } from '../rpg/rpgData';
import { createNewgrangeTextures, NewgrangeTextureLibrary } from './newgrangeTextures';
import { createBriefingVisual3D } from '../../utils/threeBriefingBeacon';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  blocksLight?: boolean;
}

export interface FocusedTarget {
  kind: 'tablet' | 'pedestal' | 'relic';
  id: string;
  label: string;
  buttonText: string;
  dialogue?: RpgDialogue;
  pedestalIndex?: number;
}

interface PedestalObj {
  index: number;
  label: string;
  x: number;
  z: number;
  /** 0..7 in 45° clockwise steps: 0=N(-Z), 1=NE(+X,-Z), 2=E(+X), 3=SE, 4=S(+Z), 5=SW, 6=W(-X), 7=NW */
  step: number;
  currentAngle: number;
  targetAngle: number;
  turntable: THREE.Group;
  discMaterial: THREE.MeshStandardMaterial;
  rimLight: THREE.PointLight;
  lit: boolean;
}

interface TabletObj {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  dialogue: RpgDialogue;
  material: THREE.MeshStandardMaterial;
}

interface TorchObj {
  light: THREE.PointLight;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  phase: number;
  baseIntensity: number;
}

interface BeamSegmentMeshes {
  core: THREE.Mesh;
  halo: THREE.Mesh;
  flare: THREE.Mesh;
}

export interface Newgrange3DWorld {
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
  solved: boolean;
  relicCollected: boolean;
  resolveCollision: (x: number, z: number) => { x: number; z: number };
  getFocusedTarget: () => FocusedTarget | null;
  rotatePedestal: (index: number) => { newlySolved: boolean; litCount: number };
  collectRelic: () => boolean;
  setBriefingUnlocked: (unlocked: boolean) => void;
  resetPuzzle: () => void;
  update: (dt: number, elapsed: number, isMoving: boolean) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

const EYE_HEIGHT = 1.62;
const PLAYER_RADIUS = 0.34;
const BEAM_Y = 1.38;
const BASIN_X = 0.0;
const BASIN_Z = -17.8;

const STEP_DIRS: Array<{ dx: number; dz: number }> = [
  { dx: 0, dz: -1 }, // 0: North (-Z)
  { dx: Math.SQRT1_2, dz: -Math.SQRT1_2 }, // 1: NE (+X, -Z)
  { dx: 1, dz: 0 }, // 2: East (+X)
  { dx: Math.SQRT1_2, dz: Math.SQRT1_2 }, // 3: SE (+X, +Z)
  { dx: 0, dz: 1 }, // 4: South (+Z)
  { dx: -Math.SQRT1_2, dz: Math.SQRT1_2 }, // 5: SW (-X, +Z)
  { dx: -1, dz: 0 }, // 6: West (-X)
  { dx: -Math.SQRT1_2, dz: -Math.SQRT1_2 }, // 7: NW (-X, -Z)
];

const TABLET_DIALOGUES: Record<string, RpgDialogue> = {
  entrance_tablet: {
    kind: 'tablet',
    speaker: 'CARVED ENTRANCE TABLET',
    lines: [
      'NEWGRANGE (BRÚ NA BÓINNE) WAS BUILT OVER 5,200 YEARS AGO WITH WHITE WICKLOW QUARTZ AND A TRIPLE-SPIRAL KERBSTONE — OLDER THAN STONEHENGE AND THE PYRAMIDS!',
      'EVERY WINTER SOLSTICE ON 21 DECEMBER, THE RISING SUN SHINES THROUGH THE NARROW ROOF-BOX ABOVE THIS DOORWAY TO LIGHT UP THE INNER STONE CHAMBER!',
    ],
  },
  passage_tablet: {
    kind: 'tablet',
    speaker: 'SOLSTICE PASSAGE TABLET',
    lines: [
      'EVERY WINTER SOLSTICE (21 DECEMBER), THE RISING SUN SHINES THROUGH THE NARROW ROOF-BOX ABOVE THE DOORWAY AND TRAVELS 19 METRES DOWN THIS DARK PASSAGE.',
      'INSIDE THE TALL CRUCIFORM CHAMBER AHEAD STAND 4 POLISHED BRONZE MIRROR PEDESTALS. THREE GUIDE THE SUNBEAM AROUND THE CENTRAL STONE — ONE IS A DECOY!',
      'PRESS A TO TURN EACH PEDESTAL 45° UNTIL THE GOLDEN WINTER SOLSTICE BEAM STRIKES THE NORTH INNER BASIN!',
    ],
  },
};

// Reusable scratch vectors (zero GC inside animation loop!)
const _camForward = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _segStart = new THREE.Vector3();
const _segEnd = new THREE.Vector3();
const _segDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _fogDark = new THREE.Color(0x0a0d14);
const _fogGold = new THREE.Color(0x2d200d);
const _hemiSkyDark = new THREE.Color(0x4b5c7a);
const _hemiSkyGold = new THREE.Color(0xffd27d);
const _hemiGroundDark = new THREE.Color(0x1f1913);
const _hemiGroundGold = new THREE.Color(0x6e4a1c);

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Ray vs 2D AABB intersection (returns t > 0 or Infinity) */
function intersectRayBox2D(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  box: ColliderBox
): number {
  let tmin = -Infinity;
  let tmax = Infinity;

  if (Math.abs(dx) < 1e-6) {
    if (ox < box.minX || ox > box.maxX) return Infinity;
  } else {
    const tx1 = (box.minX - ox) / dx;
    const tx2 = (box.maxX - ox) / dx;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  }

  if (Math.abs(dz) < 1e-6) {
    if (oz < box.minZ || oz > box.maxZ) return Infinity;
  } else {
    const tz1 = (box.minZ - oz) / dz;
    const tz2 = (box.maxZ - oz) / dz;
    tmin = Math.max(tmin, Math.min(tz1, tz2));
    tmax = Math.min(tmax, Math.max(tz1, tz2));
  }

  if (tmax < 0 || tmin > tmax) return Infinity;
  return tmin > 0.08 ? tmin : Infinity;
}

/** Ray vs 2D circle intersection for mirror discs and the central solstice basin */
function intersectRayCircle2D(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  cx: number,
  cz: number,
  radius: number
): number {
  const fx = ox - cx;
  const fz = oz - cz;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - radius * radius;
  const disc = b * b - 4 * c;
  if (disc < 0) return Infinity;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) * 0.5;
  if (t1 > 0.25) return t1;
  return Infinity;
}

export function createNewgrange3DWorld(container: HTMLElement): Newgrange3DWorld {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(320, container.clientWidth || 800);
  const height = Math.max(200, container.clientHeight || 450);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  // Cap pixel ratio at 1.5 for crisp Surface Pro tablet performance (1.0 on software WebGL)
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0d14);
  const fog = new THREE.FogExp2(0x0a0d14, 0.052);
  scene.fog = fog;

  // Procedural studio environment map so polished bronze & golden relic gleam realistically
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.42;
  roomEnv.dispose();
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(64, width / height, 0.1, 70);
  camera.rotation.order = 'YXZ';

  // Procedural offscreen Canvas PBR textures (100% offline, map + bumpMap)
  const textures: NewgrangeTextureLibrary = createNewgrangeTextures(renderer);

  // Track created geometries & materials for rock-solid cleanup on unmount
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

  // Shared PBR Materials
  const quartzMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.quartz.map,
      bumpMap: textures.quartz.bumpMap,
      bumpScale: 0.11,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const kerbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.kerbstone.map,
      bumpMap: textures.kerbstone.bumpMap,
      bumpScale: 0.14,
      roughness: 0.86,
      metalness: 0.03,
    })
  );
  const megalithMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.megalith.map,
      bumpMap: textures.megalith.bumpMap,
      bumpScale: 0.13,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const corbelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.corbelStone.map,
      bumpMap: textures.corbelStone.bumpMap,
      bumpScale: 0.12,
      roughness: 0.88,
      metalness: 0.05,
    })
  );
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.earthFloor.map,
      bumpMap: textures.earthFloor.bumpMap,
      bumpScale: 0.09,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.grassMound.map,
      bumpMap: textures.grassMound.bumpMap,
      bumpScale: 0.08,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262422,
      roughness: 0.52,
      metalness: 0.82,
    })
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b311c,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4c24d,
      roughness: 0.24,
      metalness: 0.9,
      emissive: new THREE.Color(0x5a3700),
      emissiveIntensity: 0.35,
    })
  );

  // =========================================================================
  // LIGHTING RIG (Cool pre-dawn hemisphere + warm flickering torches + solstice gold)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x4b5c7a, 0x1f1913, 0.72);
  scene.add(hemiLight);

  // Pre-dawn winter solstice sunrise light illuminating the white quartz exterior & Kerbstone K1
  const dawnKey = new THREE.DirectionalLight(0xffcf88, 1.45);
  dawnKey.position.set(5, 8, 16);
  scene.add(dawnKey);

  // Warm dawn spotlight right on the Kerbstone & Roof-Box entrance
  const entranceWarmLight = new THREE.PointLight(0xffb454, 4.2, 12, 1.65);
  entranceWarmLight.position.set(0, 2.6, 7.0);
  scene.add(entranceWarmLight);

  // Chamber solstice illumination light (starts dark, floods golden when puzzle is solved!)
  const chamberSolsticeLight = new THREE.PointLight(0xffcc55, 0.4, 22, 1.35);
  chamberSolsticeLight.position.set(0, 4.5, -14.2);
  scene.add(chamberSolsticeLight);

  const basinGlowLight = new THREE.PointLight(0xffd260, 0.35, 9, 1.6);
  basinGlowLight.position.set(BASIN_X, 1.65, BASIN_Z);
  scene.add(basinGlowLight);

  // Subtle player handheld lantern fill so nearby stone textures & bump maps always read crisply
  const playerLantern = new THREE.PointLight(0xffb86c, 1.15, 6.5, 2.0);
  playerLantern.position.set(0, 1.5, 9.4);
  scene.add(playerLantern);

  // Colliders list (solid walls, kerbstones, pedestals, basins)
  const colliders: ColliderBox[] = [];
  const addCollider = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    blocksLight = true
  ) => {
    colliders.push({ minX, maxX, minZ, maxZ, blocksLight });
  };

  // =========================================================================
  // 1. CONTINUOUS FLOOR & NATURAL OUTDOOR FORECOURT MOUND TERRAIN
  // =========================================================================
  // Packed earth floor covering forecourt, passage, and entire cruciform chamber
  const mainFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18, 34)), floorMat);
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.position.set(0, 0, -4.5);
  scene.add(mainFloor);

  // Natural grassy Irish hillside surrounding the forecourt (no floating void!)
  const outerGround = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(36, 36)), grassMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(0, -0.02, 2);
  scene.add(outerGround);

  // Great Turf Mound crowning the white quartz drum of Newgrange
  const moundGeo = trackGeo(new THREE.SphereGeometry(14.5, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.44));
  const moundMesh = new THREE.Mesh(moundGeo, grassMat);
  moundMesh.scale.set(1.1, 0.44, 1.12);
  moundMesh.position.set(0, 2.2, -9.8);
  scene.add(moundMesh);

  // Natural ring of standing stones & low mossy earthen boulders around the outer forecourt perimeter
  const outerRingBoulders = [
    [-6.6, 8.8, 1.5, 1.7],
    [-5.4, 11.2, 1.6, 1.3],
    [-2.4, 12.0, 1.9, 1.2],
    [2.4, 12.0, 1.8, 1.25],
    [5.5, 11.0, 1.5, 1.4],
    [6.7, 8.6, 1.6, 1.8],
    [-7.8, 5.8, 1.4, 2.1],
    [7.8, 5.8, 1.4, 2.1],
  ];
  const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(1, 1));
  outerRingBoulders.forEach(([bx, bz, bw, bh], i) => {
    const b = new THREE.Mesh(boulderGeo, megalithMat);
    b.scale.set(bw, bh * 0.72, bw * 0.85);
    b.position.set(bx, bh * 0.45, bz);
    b.rotation.set(0.1 * i, i * 0.9, 0.06 * i);
    scene.add(b);
  });

  // Forecourt outer perimeter bounds aligned to the standing stone ring
  addCollider(-8.5, -5.8, 3.6, 12.0, false);
  addCollider(5.8, 8.5, 3.6, 12.0, false);
  addCollider(-6.2, 6.2, 10.8, 12.2, false);

  // =========================================================================
  // 2. CURVED WHITE QUARTZ FAÇADE, KERBSTONE K1 & ROOF-BOX OPENING
  // =========================================================================
  const facadeGroup = new THREE.Group();
  const wingGeo = trackGeo(new THREE.BoxGeometry(3.15, 3.5, 1.22));
  const wingCurbGeo = trackGeo(new THREE.BoxGeometry(3.0, 0.92, 0.44));

  // Left & Right curved quartz retaining walls widened away from the doorway so the flanking kerbstones leave a generous walkway
  const facadeAngles = [-0.58, -0.4, -0.22, 0.22, 0.4, 0.58];
  facadeAngles.forEach((ang, idx) => {
    const radius = 15.2;
    const fx = Math.sin(ang) * radius;
    const fz = -11.0 + Math.cos(ang) * radius;

    const wallSeg = new THREE.Mesh(wingGeo, quartzMat);
    wallSeg.position.set(fx, 1.75, fz);
    wallSeg.rotation.y = ang;
    facadeGroup.add(wallSeg);

    // Lower granite curbstone lining the foot of the white quartz façade (authentic Newgrange!)
    const kerbBase = new THREE.Mesh(wingCurbGeo, idx % 2 === 0 ? megalithMat : corbelMat);
    kerbBase.position.set(fx + Math.sin(ang) * 0.72, 0.46, fz + Math.cos(ang) * 0.72);
    kerbBase.rotation.y = ang;
    facadeGroup.add(kerbBase);
  });
  scene.add(facadeGroup);

  // Solid colliders for left & right quartz façade wings (generous 3.12m entrance opening X: -1.56 to +1.56)
  addCollider(-7.8, -1.56, 3.2, 4.45, true);
  addCollider(1.56, 7.8, 3.2, 4.45, true);

  // Recessed Quartz Façade Brow above the widened entrance portal + Famous ROOF-BOX aperture
  const portalLeftPillar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.64, 2.75, 1.15)),
    megalithMat
  );
  portalLeftPillar.position.set(-1.82, 1.38, 3.8);
  portalLeftPillar.rotation.z = -0.04;
  scene.add(portalLeftPillar);

  const portalRightPillar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.64, 2.75, 1.15)),
    megalithMat
  );
  portalRightPillar.position.set(1.82, 1.38, 3.8);
  portalRightPillar.rotation.z = 0.04;
  scene.add(portalRightPillar);

  // Heavy entrance lintel stone right beneath the roof-box
  const entranceLintel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.35, 0.34, 1.35)),
    corbelMat
  );
  entranceLintel.position.set(0, 2.12, 3.8);
  scene.add(entranceLintel);

  // Quartz brow above the roof-box
  const upperBrow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.45, 1.05, 1.35)),
    quartzMat
  );
  upperBrow.position.set(0, 3.18, 3.8);
  scene.add(upperBrow);

  // Roof-Box Side Cheeks framing the famous Winter Solstice slit opening (Y = 2.27..2.64)
  const roofBoxLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.65, 0.42, 1.28)),
    quartzMat
  );
  roofBoxLeft.position.set(-1.35, 2.48, 3.8);
  scene.add(roofBoxLeft);

  const roofBoxRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.65, 0.42, 1.28)),
    quartzMat
  );
  roofBoxRight.position.set(1.35, 2.48, 3.8);
  scene.add(roofBoxRight);

  // Glowing golden Solstice Dawn aperture inside the Roof-Box!
  const roofBoxGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe494,
    })
  );
  const roofBoxSlit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.02, 0.28, 0.25)),
    roofBoxGlowMat
  );
  roofBoxSlit.position.set(0, 2.46, 3.92);
  scene.add(roofBoxSlit);

  // Iconic Entrance Kerbstone (K1) — positioned cleanly forward at Z = 6.75 for a generous 2m+ walkway behind and around it
  const kerbGroup = new THREE.Group();
  kerbGroup.position.set(0, 0, 6.75);
  const k1Body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.84, 1.02, 0.48)), kerbMat);
  k1Body.position.y = 0.51;
  kerbGroup.add(k1Body);
  // Sculpted weathered cap stone ridge on K1 so it reads as a chiseled boulder, not a box
  const k1Cap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 1.8, 10)),
    megalithMat
  );
  k1Cap.rotation.z = Math.PI / 2;
  k1Cap.scale.set(0.65, 1, 1);
  k1Cap.position.y = 1.02;
  kerbGroup.add(k1Cap);
  // Ground plinth stones anchoring K1 into the earth
  const k1Base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.14, 0.66)), corbelMat);
  k1Base.position.y = 0.07;
  kerbGroup.add(k1Base);
  scene.add(kerbGroup);

  // Collider for Kerbstone K1 (2.0m+ unobstructed walkway behind K1 and wide gaps on both flanks!)
  addCollider(-0.96, 0.96, 6.48, 7.02, false);

  // =========================================================================
  // 3. MEGALITHIC PASSAGE (Widened Corridor with Angled Orthostats + Overhead Lintels)
  // =========================================================================
  const orthostatGeo = trackGeo(new THREE.BoxGeometry(0.62, 2.55, 1.08));
  const lintelGeo = trackGeo(new THREE.BoxGeometry(3.98, 0.44, 1.18));

  for (let i = 0; i < 11; i++) {
    const pz = 2.95 - i * 1.1;
    const tiltJitter = ((i % 3) - 1) * 0.025;

    // Left upright megalithic orthostat (angled subtly inward like real Newgrange)
    const leftOrtho = new THREE.Mesh(orthostatGeo, i % 2 === 0 ? megalithMat : corbelMat);
    leftOrtho.position.set(-1.72 - (i % 2) * 0.05, 1.26, pz);
    leftOrtho.rotation.z = -0.065 + tiltJitter;
    leftOrtho.rotation.y = ((i % 3) - 1) * 0.04;
    scene.add(leftOrtho);

    // Right upright megalithic orthostat
    const rightOrtho = new THREE.Mesh(orthostatGeo, i % 2 === 1 ? megalithMat : corbelMat);
    rightOrtho.position.set(1.72 + ((i + 1) % 2) * 0.05, 1.26, pz);
    rightOrtho.rotation.z = 0.065 - tiltJitter;
    rightOrtho.rotation.y = -((i % 3) - 1) * 0.04;
    scene.add(rightOrtho);

    // Heavy transverse stone lintel slab overhead
    const lintel = new THREE.Mesh(lintelGeo, i % 2 === 0 ? corbelMat : megalithMat);
    lintel.position.set(0, 2.58 + (i % 2) * 0.04, pz);
    lintel.rotation.z = ((i % 3) - 1) * 0.015;
    scene.add(lintel);
  }

  // Solid passage side wall colliders (generous 2.80m walkable corridor X = -1.40..+1.40 from Z = +3.6 to -8.6)
  addCollider(-2.8, -1.4, -8.6, 3.6, true);
  addCollider(1.4, 2.8, -8.6, 3.6, true);

  // =========================================================================
  // 4. CRUCIFORM INNER CHAMBER (Stepped Corbelled Ceiling + 3 Stone Basins)
  // =========================================================================
  // Helper to build a row of megalithic chamber wall slabs
  const addChamberWall = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height = 3.2,
    thickness = 0.72
  ) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const segs = Math.max(1, Math.round(len / 1.35));
    const ang = Math.atan2(x2 - x1, z2 - z1);

    for (let s = 0; s < segs; s++) {
      const t = (s + 0.5) / segs;
      const sx = x1 + (x2 - x1) * t;
      const sz = z1 + (z2 - z1) * t;
      const slabLen = len / segs + 0.14;
      const slab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(thickness, height + (s % 2) * 0.12, slabLen)),
        s % 2 === 0 ? megalithMat : corbelMat
      );
      slab.position.set(sx, height * 0.5, sz);
      slab.rotation.y = ang + ((s % 3) - 1) * 0.03;
      scene.add(slab);
    }

    // Add corresponding axis-aligned collider box
    const pad = thickness * 0.5;
    addCollider(
      Math.min(x1, x2) - pad,
      Math.max(x1, x2) + pad,
      Math.min(z1, z2) - pad,
      Math.max(z1, z2) + pad,
      true
    );
  };

  // South chamber shoulders aligned flush with the widened passage (inner collider opening = -1.40..+1.40)
  addChamberWall(-4.6, -8.6, -1.76, -8.6, 3.1);
  addChamberWall(1.76, -8.6, 4.6, -8.6, 3.1);

  // South-West & South-East chamber flanks
  addChamberWall(-4.6, -8.6, -4.6, -12.0, 3.1);
  addChamberWall(4.6, -8.6, 4.6, -12.0, 3.1);

  // West Cruciform Recess Alcove (X = -4.6 to -6.6, Z = -12.0 to -15.4)
  addChamberWall(-4.6, -12.0, -6.5, -12.0, 2.7);
  addChamberWall(-6.5, -12.0, -6.5, -15.4, 2.7);
  addChamberWall(-6.5, -15.4, -4.6, -15.4, 2.7);

  // East Cruciform Recess Alcove (X = +4.6 to +6.5, Z = -12.0 to -15.4)
  addChamberWall(4.6, -12.0, 6.5, -12.0, 2.7);
  addChamberWall(6.5, -12.0, 6.5, -15.4, 2.7);
  addChamberWall(6.5, -15.4, 4.6, -15.4, 2.7);

  // North-West & North-East chamber shoulders leading to the North Solstice Recess
  addChamberWall(-4.6, -15.4, -4.6, -16.8, 3.1);
  addChamberWall(4.6, -15.4, 4.6, -16.8, 3.1);
  addChamberWall(-4.6, -16.8, -2.15, -16.8, 3.1);
  addChamberWall(2.15, -16.8, 4.6, -16.8, 3.1);

  // North (Central Inner) Recess Alcove (X = -2.15 to +2.15, Z = -16.8 to -19.3)
  addChamberWall(-2.15, -16.8, -2.15, -19.3, 2.85);
  addChamberWall(2.15, -16.8, 2.15, -19.3, 2.85);
  addChamberWall(-2.15, -19.3, 2.15, -19.3, 2.85);

  // Recess Alcove Roof Slabs (West, East, North)
  const sideRoofGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.45, 4.2));
  const westRoof = new THREE.Mesh(sideRoofGeo, corbelMat);
  westRoof.position.set(-5.5, 2.78, -13.7);
  scene.add(westRoof);
  const eastRoof = new THREE.Mesh(sideRoofGeo, corbelMat);
  eastRoof.position.set(5.5, 2.78, -13.7);
  scene.add(eastRoof);
  const northRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 0.45, 3.1)), corbelMat);
  northRoof.position.set(0, 2.95, -18.0);
  scene.add(northRoof);

  // Dramatic Stepped Corbelled Vault Ceiling (7 inward-stepping octagonal stone courses!)
  const corbelCenterZ = -12.9;
  const corbelCourses = 7;
  for (let tier = 0; tier < corbelCourses; tier++) {
    const y = 3.05 + tier * 0.46;
    const radius = 5.45 - tier * 0.62;
    const sides = 8;
    const segLen = 2 * radius * Math.tan(Math.PI / sides) + 0.55;
    const blockGeo = trackGeo(new THREE.BoxGeometry(segLen, 0.52, 0.92));

    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + Math.PI / 8;
      const slab = new THREE.Mesh(blockGeo, (tier + s) % 2 === 0 ? corbelMat : megalithMat);
      slab.position.set(Math.sin(a) * radius, y, corbelCenterZ + Math.cos(a) * radius);
      slab.rotation.y = a;
      scene.add(slab);
    }
  }
  // Massive crowning capstone closing the top of the corbelled vault (Y = 6.32)
  const capstone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.3, 2.5, 0.5, 8)),
    megalithMat
  );
  capstone.position.set(0, 6.36, corbelCenterZ);
  scene.add(capstone);

  // Carved Central Megalithic Standing Stone (creates dramatic centerpiece + necessitates 3-pedestal bounce!)
  const centerMonolith = new THREE.Group();
  centerMonolith.position.set(0, 0, -14.35);
  const cmBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.24, 0.72)), corbelMat);
  cmBase.position.y = 0.12;
  centerMonolith.add(cmBase);
  const cmBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 1.92, 0.48)), kerbMat);
  cmBody.position.y = 1.15;
  centerMonolith.add(cmBody);
  const cmCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.36, 1.0, 6)), megalithMat);
  cmCrown.rotation.z = Math.PI / 2;
  cmCrown.position.y = 2.16;
  centerMonolith.add(cmCrown);
  scene.add(centerMonolith);
  addCollider(-0.62, 0.62, -14.72, -13.98, true);

  // =========================================================================
  // 5. THREE CARVED STONE RECESS BASINS (Composite LatheGeometry bowls + plinths)
  // =========================================================================
  const basinProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.68, 0.16),
    new THREE.Vector2(0.76, 0.36),
    new THREE.Vector2(0.64, 0.4),
    new THREE.Vector2(0.52, 0.2),
    new THREE.Vector2(0.0, 0.16),
  ];
  const basinBowlGeo = trackGeo(new THREE.LatheGeometry(basinProfile, 18));

  const buildStoneBasin = (bx: number, bz: number, isCentralAltar: boolean) => {
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.64, 0.74, isCentralAltar ? 0.66 : 0.48, 10)),
      corbelMat
    );
    plinth.position.y = isCentralAltar ? 0.33 : 0.24;
    g.add(plinth);

    const bowl = new THREE.Mesh(basinBowlGeo, isCentralAltar ? kerbMat : megalithMat);
    bowl.position.y = isCentralAltar ? 0.64 : 0.46;
    if (isCentralAltar) bowl.scale.set(1.12, 1.12, 1.12);
    g.add(bowl);

    if (isCentralAltar) {
      // Golden solstice receptor ring resting inside the central inner basin
      const receptor = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.46, 0.045, 8, 24)),
        goldTrimMat
      );
      receptor.rotation.x = Math.PI / 2;
      receptor.position.y = 1.02;
      g.add(receptor);

      // Rising golden target crystal/orb catch point at BEAM_Y so the sunbeam lands visibly!
      const catchOrb = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.16, 0)),
        goldTrimMat
      );
      catchOrb.position.y = BEAM_Y;
      g.add(catchOrb);
    }

    scene.add(g);
    addCollider(bx - 0.82, bx + 0.82, bz - 0.82, bz + 0.82, false);
  };

  buildStoneBasin(-5.45, -13.7, false); // West Recess Basin
  buildStoneBasin(5.45, -13.7, false); // East Recess Basin
  buildStoneBasin(BASIN_X, BASIN_Z, true); // Central Inner Solstice Basin (Target!)

  // =========================================================================
  // 6. WARM FLICKERING WALL TORCHES (Passage + Chamber)
  // =========================================================================
  const torches: TorchObj[] = [];
  const flameOuterGeo = trackGeo(new THREE.ConeGeometry(0.085, 0.24, 7));
  const flameInnerGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.14, 6));
  const flameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff7b1a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const flameInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff0a8,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const addTorch = (tx: number, ty: number, tz: number, wallSide: -1 | 1, intensity = 3.2) => {
    const g = new THREE.Group();
    g.position.set(tx, ty, tz);

    const bracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.08, 0.08)), ironMat);
    bracket.position.x = wallSide * 0.1;
    g.add(bracket);

    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.028, 0.44, 7)), woodMat);
    handle.position.y = -0.06;
    handle.rotation.z = wallSide * 0.18;
    g.add(handle);

    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.05, 0.09, 8)), ironMat);
    cup.position.set(-wallSide * 0.03, 0.16, 0);
    g.add(cup);

    const flameOuter = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    flameOuter.position.set(-wallSide * 0.03, 0.3, 0);
    g.add(flameOuter);

    const flameInner = new THREE.Mesh(flameInnerGeo, flameInnerMat);
    flameInner.position.set(-wallSide * 0.03, 0.27, 0);
    g.add(flameInner);

    const light = new THREE.PointLight(0xff8c2e, intensity, 8.8, 1.75);
    light.position.set(-wallSide * 0.18, 0.34, 0);
    g.add(light);

    scene.add(g);
    torches.push({
      light,
      flameOuter,
      flameInner,
      phase: torches.length * 1.73,
      baseIntensity: intensity,
    });
  };

  addTorch(-1.36, 1.75, 2.2, -1, 3.3);
  addTorch(1.36, 1.75, -1.4, 1, 3.3);
  addTorch(-1.36, 1.75, -5.0, -1, 3.3);
  addTorch(1.36, 1.75, -8.0, 1, 3.6);
  addTorch(-4.2, 2.05, -10.8, -1, 4.0);
  addTorch(4.2, 2.05, -10.8, 1, 4.0);

  // =========================================================================
  // 7. TWO GLOWING, MOSSY CARVED STONE TABLETS (Entrance + Passage)
  // =========================================================================
  const tablets: TabletObj[] = [];
  const addStoneTablet = (
    id: string,
    label: string,
    x: number,
    z: number,
    rotY: number
  ) => {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.tablet.map,
        bumpMap: textures.tablet.bumpMap,
        bumpScale: 0.12,
        emissiveMap: textures.tablet.emissiveMap,
        emissive: new THREE.Color(0xffb833),
        emissiveIntensity: 0.95,
        roughness: 0.82,
        metalness: 0.05,
      })
    );
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.24, 0.36)), corbelMat);
    base.position.y = 0.12;
    g.add(base);

    const stele = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 1.18, 0.18)), mat);
    stele.position.y = 0.82;
    g.add(stele);

    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 0.78, 8)), megalithMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.y = 1.42;
    g.add(cap);

    const glow = new THREE.PointLight(0xffb844, 0.85, 3.2, 2.0);
    glow.position.set(0, 1.0, 0.28);
    g.add(glow);

    scene.add(g);
    tablets.push({
      id,
      label,
      x,
      y: 0.95,
      z,
      dialogue: TABLET_DIALOGUES[id],
      material: mat,
    });
  };

  // Tablet 1: Freestanding clearly to the left of the doorway & well in front of the side kerbstone (zero clipping!)
  addStoneTablet('entrance_tablet', 'ENTRANCE STONE TABLET', -2.58, 5.85, 0.52);
  addCollider(-2.94, -2.22, 5.58, 6.12, false);

  // Tablet 2: Tucked cleanly along the widened right passage orthostat wall
  addStoneTablet('passage_tablet', 'SOLSTICE PASSAGE TABLET', 1.24, -2.6, -Math.PI / 2 + 0.18);

  // Pulsing golden STEP 1 beacon above the Entrance Stone Tablet + shimmering golden seal at doorway
  const briefingVisual = createBriefingVisual3D({
    beaconPos: { x: -2.58, y: 0, z: 5.85 },
    sealPos: { x: 0, y: 1.4, z: 4.1, width: 2.2, height: 2.6 },
  });
  scene.add(briefingVisual.group);

  // =========================================================================
  // 8. FOUR ROTATABLE STONE PEDESTALS WITH POLISHED BRONZE DISCS (3 + 1 Decoy)
  // =========================================================================
  const pedestals: PedestalObj[] = [];
  const initialPedestalConfigs = [
    { x: 0.0, z: -11.2, startStep: 3, label: 'SOUTH BRONZE PEDESTAL' }, // P1: Aim West (6) -> P2
    { x: -3.2, z: -11.2, startStep: 5, label: 'WEST BRONZE PEDESTAL' }, // P2: Aim North (0) -> P3
    { x: -3.2, z: -14.6, startStep: 2, label: 'NORTH-WEST BRONZE PEDESTAL' }, // P3: Aim NE (1) -> Central Basin!
    { x: 3.2, z: -11.2, startStep: 4, label: 'EAST BRONZE PEDESTAL' }, // P4: Interactive Decoy
  ];

  const pedPlinthGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.56, 0.22, 8));
  const pedShaftGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 0.86, 8));
  const pedCollarGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.34, 0.12, 12));
  const bronzeDiscGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24));
  const pointerGeo = trackGeo(new THREE.ConeGeometry(0.085, 0.22, 4));

  initialPedestalConfigs.forEach((cfg, idx) => {
    const root = new THREE.Group();
    root.position.set(cfg.x, 0, cfg.z);

    // Fixed heavy carved stone base & shaft
    const plinth = new THREE.Mesh(pedPlinthGeo, corbelMat);
    plinth.position.y = 0.11;
    root.add(plinth);

    const shaft = new THREE.Mesh(pedShaftGeo, megalithMat);
    shaft.position.y = 0.64;
    root.add(shaft);

    // Rotating upper turntable + cradle + polished bronze disc + golden directional pointer
    const turntable = new THREE.Group();
    turntable.position.y = 1.08;

    const collar = new THREE.Mesh(pedCollarGeo, corbelMat);
    collar.position.y = 0.06;
    turntable.add(collar);

    const leftArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.38, 0.09)), ironMat);
    leftArm.position.set(-0.34, 0.28, 0);
    turntable.add(leftArm);

    const rightArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.38, 0.09)), ironMat);
    rightArm.position.set(0.34, 0.28, 0);
    turntable.add(rightArm);

    const discMaterial = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.bronze.map,
        bumpMap: textures.bronze.bumpMap,
        bumpScale: 0.05,
        roughness: 0.22,
        metalness: 0.88,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0.0,
      })
    );

    const disc = new THREE.Mesh(bronzeDiscGeo, discMaterial);
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 0.3; // World Y = 1.38 = BEAM_Y!
    turntable.add(disc);

    // Gleaming golden rim bezel + forward pointer arrow pointing toward -Z in local space
    const bezel = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.37, 0.032, 8, 24)),
      goldTrimMat
    );
    bezel.position.y = 0.3;
    turntable.add(bezel);

    const pointer = new THREE.Mesh(pointerGeo, goldTrimMat);
    pointer.rotation.x = -Math.PI / 2;
    pointer.position.set(0, 0.08, -0.45);
    turntable.add(pointer);

    const rimLight = new THREE.PointLight(0xffcb52, 0.0, 4.8, 1.8);
    rimLight.position.set(0, 0.34, -0.2);
    turntable.add(rimLight);

    const startAngle = -cfg.startStep * (Math.PI / 4);
    turntable.rotation.y = startAngle;
    root.add(turntable);
    scene.add(root);

    addCollider(cfg.x - 0.56, cfg.x + 0.56, cfg.z - 0.56, cfg.z + 0.56, false);

    pedestals.push({
      index: idx,
      label: cfg.label,
      x: cfg.x,
      z: cfg.z,
      step: cfg.startStep,
      currentAngle: startAngle,
      targetAngle: startAngle,
      turntable,
      discMaterial,
      rimLight,
      lit: false,
    });
  });

  // =========================================================================
  // 9. REAL-TIME VOLUMETRIC GOLDEN SOLSTICE SUNBEAM POOL (Additive Blending)
  // =========================================================================
  const MAX_BEAM_SEGMENTS = 6;
  const beamCoreGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1, 10, 1, true));
  const beamHaloGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 1, 12, 1, true));
  const beamFlareGeo = trackGeo(new THREE.SphereGeometry(0.26, 12, 10));

  const beamCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff5c2,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const beamHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffb833,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const beamFlareMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const beamSegments: BeamSegmentMeshes[] = [];
  for (let i = 0; i < MAX_BEAM_SEGMENTS; i++) {
    const core = new THREE.Mesh(beamCoreGeo, beamCoreMat);
    const halo = new THREE.Mesh(beamHaloGeo, beamHaloMat);
    const flare = new THREE.Mesh(beamFlareGeo, beamFlareMat);
    core.visible = false;
    halo.visible = false;
    flare.visible = false;
    core.renderOrder = 5;
    halo.renderOrder = 4;
    flare.renderOrder = 6;
    scene.add(core, halo, flare);
    beamSegments.push({ core, halo, flare });
  }

  // =========================================================================
  // 10. SPINNING 3D GLOWING "SOLSTICE SUNSTONE" RELIC (Rises Above Altar)
  // =========================================================================
  const relicGroup = new THREE.Group();
  relicGroup.position.set(BASIN_X, 0.85, BASIN_Z);
  relicGroup.visible = false;

  const relicMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd75e,
      emissive: new THREE.Color(0xffaa1d),
      emissiveIntensity: 1.25,
      roughness: 0.18,
      metalness: 0.92,
    })
  );
  const relicCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 24)), relicMat);
  relicCore.rotation.x = Math.PI / 2;
  relicGroup.add(relicCore);

  // 8 sculpted golden sun-rays radiating around the Solstice Sunstone disc
  const rayGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.24, 4));
  for (let r = 0; r < 8; r++) {
    const ang = (r / 8) * Math.PI * 2;
    const ray = new THREE.Mesh(rayGeo, relicMat);
    ray.position.set(Math.cos(ang) * 0.36, Math.sin(ang) * 0.36, 0);
    ray.rotation.z = ang - Math.PI / 2;
    relicGroup.add(ray);
  }

  const relicRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.46, 0.025, 8, 28)),
    goldTrimMat
  );
  relicGroup.add(relicRing);

  const relicLight = new THREE.PointLight(0xffcf4d, 5.5, 8.5, 1.5);
  relicGroup.add(relicLight);
  scene.add(relicGroup);

  // =========================================================================
  // 11. DRIFTING ATMOSPHERIC DUST MOTES (THREE.Points)
  // =========================================================================
  const DUST_COUNT = 260;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustSeeds = new Float32Array(DUST_COUNT);
  for (let i = 0; i < DUST_COUNT; i++) {
    const inPassage = i < 110;
    if (inPassage) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 2.1;
      dustPositions[i * 3 + 1] = 0.25 + Math.random() * 2.1;
      dustPositions[i * 3 + 2] = -8.5 + Math.random() * 13.0;
    } else {
      dustPositions[i * 3] = (Math.random() - 0.5) * 10.5;
      dustPositions[i * 3 + 1] = 0.3 + Math.random() * 5.2;
      dustPositions[i * 3 + 2] = -18.8 + Math.random() * 10.2;
    }
    dustSeeds[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.11,
      map: textures.dustMote,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      color: 0xffe4a0,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  scene.add(dustPoints);

  // =========================================================================
  // REAL-TIME SUNBEAM TRACER
  // =========================================================================
  const lightBlockingWalls = colliders.filter((c) => c.blocksLight !== false);

  const placeSegmentMesh = (
    idx: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number
  ) => {
    const seg = beamSegments[idx];
    if (!seg) return;
    _segStart.set(ax, ay, az);
    _segEnd.set(bx, by, bz);
    _segDir.subVectors(_segEnd, _segStart);
    const len = _segDir.length();
    if (len < 0.02) {
      seg.core.visible = false;
      seg.halo.visible = false;
      seg.flare.visible = false;
      return;
    }
    _segDir.divideScalar(len);

    const midX = (ax + bx) * 0.5;
    const midY = (ay + by) * 0.5;
    const midZ = (az + bz) * 0.5;

    seg.core.visible = true;
    seg.core.position.set(midX, midY, midZ);
    seg.core.scale.set(1, len, 1);
    seg.core.quaternion.setFromUnitVectors(_upVec, _segDir);

    seg.halo.visible = true;
    seg.halo.position.set(midX, midY, midZ);
    seg.halo.scale.set(1, len, 1);
    seg.halo.quaternion.setFromUnitVectors(_upVec, _segDir);

    seg.flare.visible = true;
    seg.flare.position.set(bx, by, bz);
  };

  let solved = false;
  let relicCollected = false;
  let solvedBlend = 0;
  let relicRiseY = 0.85;

  const recomputeSunbeam = (): { hitBasin: boolean; litCount: number } => {
    for (const p of pedestals) {
      p.lit = false;
    }
    for (const seg of beamSegments) {
      seg.core.visible = false;
      seg.halo.visible = false;
      seg.flare.visible = false;
    }

    // Segment 0: Roof-Box aperture (0, 2.38, 3.85) -> Pedestal 1 Bronze Disc (0, BEAM_Y, -11.2)
    const p1 = pedestals[0];
    p1.lit = true;
    placeSegmentMesh(0, 0, 2.38, 3.85, p1.x, BEAM_Y, p1.z);

    let segIdx = 1;
    let curPed: PedestalObj | null = p1;
    const visited = new Set<number>([p1.index]);
    let hitBasin = false;

    while (curPed && segIdx < MAX_BEAM_SEGMENTS) {
      const dir = STEP_DIRS[curPed.step];
      const ox = curPed.x;
      const oz = curPed.z;

      let bestT = 14.0;
      let hitType: 'wall' | 'pedestal' | 'basin' = 'wall';
      let nextPed: PedestalObj | null = null;

      // 1. Check wall & central monolith occluders
      for (const w of lightBlockingWalls) {
        const t = intersectRayBox2D(ox, oz, dir.dx, dir.dz, w);
        if (t < bestT) {
          bestT = t;
          hitType = 'wall';
        }
      }

      // 2. Check other bronze mirror pedestals
      for (const other of pedestals) {
        if (other.index === curPed.index) continue;
        const t = intersectRayCircle2D(ox, oz, dir.dx, dir.dz, other.x, other.z, 0.52);
        if (t < bestT) {
          bestT = t;
          hitType = 'pedestal';
          nextPed = other;
        }
      }

      // 3. Check Central North Solstice Basin
      const tBasin = intersectRayCircle2D(ox, oz, dir.dx, dir.dz, BASIN_X, BASIN_Z, 0.68);
      if (tBasin < bestT) {
        bestT = tBasin;
        hitType = 'basin';
        nextPed = null;
      }

      const endX = hitType === 'pedestal' && nextPed ? nextPed.x : hitType === 'basin' ? BASIN_X : ox + dir.dx * bestT;
      const endZ = hitType === 'pedestal' && nextPed ? nextPed.z : hitType === 'basin' ? BASIN_Z : oz + dir.dz * bestT;
      placeSegmentMesh(segIdx, ox, BEAM_Y, oz, endX, BEAM_Y, endZ);
      segIdx += 1;

      if (hitType === 'basin') {
        hitBasin = true;
        break;
      } else if (hitType === 'pedestal' && nextPed && !visited.has(nextPed.index)) {
        nextPed.lit = true;
        visited.add(nextPed.index);
        curPed = nextPed;
      } else {
        break;
      }
    }

    // Update each bronze disc's warm specular glow based on whether sunlight hits it
    let litCount = 0;
    for (const p of pedestals) {
      if (p.lit) {
        litCount += 1;
        p.discMaterial.emissive.setHex(0xd48e1a);
        p.discMaterial.emissiveIntensity = 0.65;
        p.rimLight.intensity = 2.1;
      } else {
        p.discMaterial.emissive.setHex(0x1e1204);
        p.discMaterial.emissiveIntensity = 0.12;
        p.rimLight.intensity = 0.25;
      }
    }

    return { hitBasin, litCount };
  };

  recomputeSunbeam();

  // Pre-warm shaders once on GPU devices
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Player state: spawns just outside the white quartz façade facing the triple-spiral Kerbstone & doorway
  const player = {
    x: 0.0,
    z: 9.4,
    yaw: 0.0,
    pitch: -0.02,
    bobPhase: 0.0,
  };

  const resolveCollision = (rawX: number, rawZ: number) => {
    let x = rawX;
    let z = rawZ;
    for (let pass = 0; pass < 3; pass++) {
      for (const box of colliders) {
        const closestX = Math.max(box.minX, Math.min(x, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
        const dx = x - closestX;
        const dz = z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const push = PLAYER_RADIUS - dist;
            x += (dx / dist) * push;
            z += (dz / dist) * push;
          } else {
            // Inside box fallback: push out along shortest axis
            const leftD = Math.abs(x - box.minX);
            const rightD = Math.abs(box.maxX - x);
            const topD = Math.abs(z - box.minZ);
            const botD = Math.abs(box.maxZ - z);
            const m = Math.min(leftD, rightD, topD, botD);
            if (m === leftD) x = box.minX - PLAYER_RADIUS;
            else if (m === rightD) x = box.maxX + PLAYER_RADIUS;
            else if (m === topD) z = box.minZ - PLAYER_RADIUS;
            else z = box.maxZ + PLAYER_RADIUS;
          }
        }
      }
    }
    return { x, z };
  };

  const getFocusedTarget = (): FocusedTarget | null => {
    camera.getWorldDirection(_camForward);
    let bestScore = -1;
    let best: FocusedTarget | null = null;

    // 1. Check spinning 3D Solstice Sunstone Relic (when solved and not yet collected)
    if (solved && !relicCollected) {
      const dx = BASIN_X - player.x;
      const dz = BASIN_Z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 3.35) {
        _toTarget.set(dx, relicRiseY - EYE_HEIGHT, dz).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.45 || dist < 1.95) {
          return {
            kind: 'relic',
            id: 'solstice_sunstone',
            label: 'SOLSTICE SUNSTONE RELIC',
            buttonText: 'COLLECT',
          };
        }
      }
    }

    // 2. Check the 4 rotatable bronze mirror pedestals
    for (const ped of pedestals) {
      const dx = ped.x - player.x;
      const dz = ped.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 3.15) {
        _toTarget.set(dx, BEAM_Y - EYE_HEIGHT, dz).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.54 || dist < 1.75) {
          const score = dot * 2 - dist * 0.25;
          if (score > bestScore) {
            bestScore = score;
            best = {
              kind: 'pedestal',
              id: `pedestal_${ped.index}`,
              label: `${ped.label} (TURN 45°)`,
              buttonText: 'ROTATE',
              pedestalIndex: ped.index,
            };
          }
        }
      }
    }

    // 3. Check the 2 glowing carved stone tablets
    for (const tab of tablets) {
      const dx = tab.x - player.x;
      const dz = tab.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 3.45) {
        _toTarget.set(dx, tab.y - EYE_HEIGHT, dz).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.52 || dist < 1.85) {
          const score = dot * 2 - dist * 0.25;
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

    return best;
  };

  const rotatePedestal = (index: number) => {
    const ped = pedestals[index];
    if (!ped) return { newlySolved: false, litCount: 1 };
    ped.step = (ped.step + 1) % 8;
    ped.targetAngle -= Math.PI / 4;

    const { hitBasin, litCount } = recomputeSunbeam();
    let newlySolved = false;
    if (hitBasin && !solved) {
      solved = true;
      newlySolved = true;
      relicGroup.visible = true;
      relicRiseY = 0.85;
    }
    return { newlySolved, litCount };
  };

  const collectRelic = () => {
    if (!solved || relicCollected) return false;
    relicCollected = true;
    relicGroup.visible = false;
    return true;
  };

  const resetPuzzle = () => {
    solved = false;
    relicCollected = false;
    solvedBlend = 0;
    relicRiseY = 0.85;
    relicGroup.visible = false;
    player.x = 0.0;
    player.z = 9.4;
    player.yaw = 0.0;
    player.pitch = -0.02;
    player.bobPhase = 0;

    pedestals.forEach((p, idx) => {
      const start = initialPedestalConfigs[idx].startStep;
      p.step = start;
      p.targetAngle = -start * (Math.PI / 4);
      p.currentAngle = p.targetAngle;
      p.turntable.rotation.y = p.currentAngle;
    });
    recomputeSunbeam();
    briefingVisual.setUnlocked(false);
  };

  const update = (dt: number, elapsed: number, isMoving: boolean) => {
    // Smooth walking head-bob
    if (isMoving) {
      player.bobPhase += dt * 9.5;
    } else {
      player.bobPhase = THREE.MathUtils.damp(player.bobPhase, Math.round(player.bobPhase / Math.PI) * Math.PI, 6, dt);
    }
    const bobOffset = isMoving ? Math.sin(player.bobPhase) * 0.042 : 0;

    camera.position.set(player.x, EYE_HEIGHT + bobOffset, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    playerLantern.position.set(player.x, EYE_HEIGHT - 0.12, player.z);

    // Smoothly damp rotating stone pedestals
    for (const ped of pedestals) {
      ped.currentAngle = THREE.MathUtils.damp(ped.currentAngle, ped.targetAngle, 9.5, dt);
      ped.turntable.rotation.y = ped.currentAngle;
    }

    // Flickering warm wall torches
    for (const t of torches) {
      const flick =
        Math.sin(elapsed * 8.4 + t.phase) * 0.24 +
        Math.sin(elapsed * 17.2 + t.phase * 2.1) * 0.12;
      t.light.intensity = t.baseIntensity + flick;
      const scY = 1.0 + flick * 0.22;
      t.flameOuter.scale.set(1.0 - flick * 0.08, scY, 1.0 - flick * 0.08);
      t.flameInner.scale.set(1.0, 1.0 + flick * 0.18, 1.0);
    }

    // Subtle pulsing rune glow on the 2 mossy stone tablets
    const runePulse = 0.85 + Math.sin(elapsed * 2.6) * 0.22;
    for (const tab of tablets) {
      tab.material.emissiveIntensity = runePulse;
    }

    // Subtle shimmer on golden solstice beam
    beamHaloMat.opacity = 0.2 + Math.sin(elapsed * 3.8) * 0.05;
    beamFlareMat.opacity = 0.56 + Math.sin(elapsed * 5.2) * 0.12;

    // Chamber golden floodlight & 3D spinning Solstice Sunstone relic rise on solve!
    const targetSolved = solved ? 1 : 0;
    solvedBlend = THREE.MathUtils.damp(solvedBlend, targetSolved, 2.2, dt);

    chamberSolsticeLight.intensity = 0.4 + solvedBlend * 26.0;
    basinGlowLight.intensity = 0.35 + solvedBlend * 11.5;
    fog.color.copy(_fogDark).lerp(_fogGold, solvedBlend * 0.85);
    scene.background = fog.color;
    fog.density = THREE.MathUtils.lerp(0.052, 0.026, solvedBlend);
    hemiLight.color.copy(_hemiSkyDark).lerp(_hemiSkyGold, solvedBlend * 0.78);
    hemiLight.groundColor.copy(_hemiGroundDark).lerp(_hemiGroundGold, solvedBlend * 0.75);
    hemiLight.intensity = 0.72 + solvedBlend * 0.65;

    if (solved && !relicCollected) {
      relicRiseY = THREE.MathUtils.damp(relicRiseY, 1.68, 2.8, dt);
      relicGroup.position.y = relicRiseY + Math.sin(elapsed * 3.2) * 0.07;
      relicGroup.rotation.y += dt * 1.45;
      relicRing.rotation.x = elapsed * 1.8;
      relicRing.rotation.y = -elapsed * 1.1;
    }

    // Gently drifting dust motes in the passage & chamber air
    const posAttr = dustGeo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < DUST_COUNT; i++) {
      const seed = dustSeeds[i];
      arr[i * 3] += Math.sin(elapsed * 0.55 + seed) * dt * 0.045;
      arr[i * 3 + 1] += dt * (0.04 + (i % 4) * 0.008);
      if (arr[i * 3 + 1] > (i < 110 ? 2.4 : 5.6)) {
        arr[i * 3 + 1] = 0.25;
      }
    }
    posAttr.needsUpdate = true;

    briefingVisual.update(elapsed, dt);

    renderer.render(scene, camera);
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
    get solved() {
      return solved;
    },
    get relicCollected() {
      return relicCollected;
    },
    resolveCollision,
    getFocusedTarget,
    rotatePedestal,
    collectRelic,
    setBriefingUnlocked: briefingVisual.setUnlocked,
    resetPuzzle,
    update,
    resize,
    dispose,
  };
}
