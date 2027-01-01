import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RpgDialogue } from '../rpg/rpgData';
import {
  createRoundhouseTextures,
  RoundhouseItemId,
  RoundhouseTextureLibrary,
} from './roundhouseTextures';
import { createBriefingVisual3D } from '../../utils/threeBriefingBeacon';

export interface RoundhouseFocusedTarget {
  kind: 'npc' | 'tablet' | 'item' | 'hearth' | 'relic';
  id: string;
  label: string;
  buttonText: string;
  dialogue?: RpgDialogue;
  itemId?: RoundhouseItemId;
}

export interface ItemPickupResult {
  status: 'correct' | 'decoy' | 'ignored';
  itemName: string;
  correctionMessage?: string;
  collectedCorrectIds: RoundhouseItemId[];
  readyToForge: boolean;
}

interface ColliderCircle {
  x: number;
  z: number;
  r: number;
}

interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface WorldInteractable {
  kind: 'npc' | 'tablet';
  id: string;
  label: string;
  buttonText: string;
  x: number;
  y: number;
  z: number;
  dialogue: RpgDialogue;
}

interface CollectibleObj {
  id: RoundhouseItemId;
  name: string;
  isCorrect: boolean;
  correctionMessage?: string;
  x: number;
  y: number;
  z: number;
  group: THREE.Group;
  sprite: THREE.Sprite;
  collected: boolean;
  baseY: number;
}

export interface Roundhouse3DWorld {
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
  collectedCorrect: RoundhouseItemId[];
  readyToForge: boolean;
  forged: boolean;
  relicCollected: boolean;
  resolveCollision: (x: number, z: number) => { x: number; z: number };
  getFocusedTarget: () => RoundhouseFocusedTarget | null;
  pickupItem: (itemId: RoundhouseItemId) => ItemPickupResult;
  triggerForge: () => boolean;
  collectRelic: () => boolean;
  setBriefingUnlocked: (unlocked: boolean) => void;
  resetRoom: () => void;
  update: (dt: number, elapsed: number, isMoving: boolean) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

const EYE_HEIGHT = 1.62;
const PLAYER_RADIUS = 0.35;
const WALL_R = 6.0;
const DOOR_HALF_W = 1.44;

const DIALOGUES: Record<string, RpgDialogue> = {
  blacksmith: {
    kind: 'npc',
    speaker: 'CELTIC BLACKSMITH',
    lines: [
      'WELCOME TO THE ROUNDHOUSE! HEAR MY HAMMER RING? IRON AGE CELTS MIXED COPPER AND TIN IN THE FIRE TO FORGE STRONG BRONZE TOOLS AND CAULDRONS!',
      'SEARCH THE CRATES AND SHELVES AROUND THE WALLS FOR COPPER ORE AND A TIN INGOT. BRING THEM WITH OATS TO THE CENTRAL CAULDRON OR MY ANVIL!',
      'BE CAREFUL — DO NOT PICK UP GOLD COINS! IRON AGE CELTS IN IRELAND TRADED CATTLE, GRAIN, AND TORCS, NOT MINTED COINS!',
    ],
  },
  blacksmith_complete: {
    kind: 'npc',
    speaker: 'CELTIC BLACKSMITH',
    lines: [
      'FINE WORK! WITH THE COPPER AND TIN FORGED INTO BRONZE AND THE OATS READY FOR THE POT, THE ROUNDHOUSE TRIAL IS COMPLETE. STEP OVER TO THE HEARTH FIRE AND CLAIM YOUR CELTIC RELIC!',
    ],
  },
  cook: {
    kind: 'npc',
    speaker: 'HEARTH COOK',
    lines: [
      'WARM YOURSELF BY THE PEAT FIRE! CELTIC FAMILIES FARMED OATS AND BARLEY TO COOK HEARTY PORRIDGE AND STEW IN OUR HANGING BRONZE CAULDRON.',
      'FIND A GOLDEN SHEAF OF OATS ON THE BENCHES ALONG THE WALL, ALONG WITH THE BLACKSMITH’S COPPER AND TIN!',
      'AND WATCH OUT FOR POTATOES OR SWEETCORN! THOSE CROPS CAME FROM THE AMERICAS AND HAD NOT REACHED IRELAND YET!',
    ],
  },
  cook_complete: {
    kind: 'npc',
    speaker: 'HEARTH COOK',
    lines: [
      'SPLENDID WORK! THE BRONZE CAULDRON IS FORGED AND OUR OATS ARE READY FOR THE PEAT FIRE — THE ROUNDHOUSE TASK IS DONE! STEP OVER TO THE HEARTH FIRE AND CLAIM YOUR CELTIC RELIC!',
    ],
  },
  door_tablet: {
    kind: 'tablet',
    speaker: 'ROUNDHOUSE LORE TABLET',
    lines: [
      'CELTIC ROUNDHOUSE (~2,200 YEARS AGO): CIRCULAR WATTLE-AND-DAUB WALLS AND A THATCHED ROOF. IRON AGE CELTS MIXED COPPER AND TIN IN THE FIRE TO FORGE STRONG BRONZE CAULDRONS AND TOOLS!',
      'SPEAK WITH THE BLACKSMITH AND HEARTH COOK INSIDE, COLLECT ONLY COPPER ORE, TIN INGOT, AND OATS SHEAF (AVOID THE 3 DECOYS), THEN DELIVER THEM TO THE CENTRAL CAULDRON!',
    ],
  },
};

const _camForward = new THREE.Vector3();
const _toTarget = new THREE.Vector3();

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

export function createRoundhouse3DWorld(container: HTMLElement): Roundhouse3DWorld {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(320, container.clientWidth || 800);
  const height = Math.max(200, container.clientHeight || 450);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const skyColor = new THREE.Color(0x2a394a);
  scene.background = skyColor;
  scene.fog = new THREE.FogExp2(0x2a394a, 0.032);

  // Procedural studio environment map so bronze cauldron, copper ore, tin ingot & relic gleam
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.45;
  roomEnv.dispose();
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(64, width / height, 0.1, 80);
  camera.rotation.order = 'YXZ';

  const textures: RoundhouseTextureLibrary = createRoundhouseTextures(renderer);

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
  const wattleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.wattleDaub.map,
      bumpMap: textures.wattleDaub.bumpMap,
      bumpScale: 0.1,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const thatchMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.thatch.map,
      bumpMap: textures.thatch.bumpMap,
      bumpScale: 0.14,
      roughness: 0.95,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );
  const timberMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.timber.map,
      bumpMap: textures.timber.bumpMap,
      bumpScale: 0.11,
      roughness: 0.85,
      metalness: 0.04,
    })
  );
  const earthMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.earthFloor.map,
      bumpMap: textures.earthFloor.bumpMap,
      bumpScale: 0.08,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.grass.map,
      bumpMap: textures.grass.bumpMap,
      bumpScale: 0.08,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.hearthStone.map,
      bumpMap: textures.hearthStone.bumpMap,
      bumpScale: 0.12,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const shieldMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.shield.map,
      bumpMap: textures.shield.bumpMap,
      bumpScale: 0.06,
      roughness: 0.65,
      metalness: 0.1,
    })
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a2b2e,
      roughness: 0.45,
      metalness: 0.85,
    })
  );
  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc98a32,
      roughness: 0.28,
      metalness: 0.88,
    })
  );

  // =========================================================================
  // LIGHTING RIG (Cool golden-hour village sky + warm flickering hearth fire)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x88a2bd, 0x3b2c1d, 0.82);
  scene.add(hemiLight);

  const sunKey = new THREE.DirectionalLight(0xffd296, 1.35);
  sunKey.position.set(10, 14, 14);
  scene.add(sunKey);

  // Main warm flickering hearth PointLight illuminating the entire roundhouse interior
  const hearthLight = new THREE.PointLight(0xff8424, 12.5, 16, 1.35);
  hearthLight.position.set(0, 1.35, 0);
  scene.add(hearthLight);

  // Secondary warm glow at the Blacksmith's forge brazier
  const forgeLight = new THREE.PointLight(0xff5e1a, 3.8, 7.5, 1.6);
  forgeLight.position.set(-4.35, 1.15, -2.75);
  scene.add(forgeLight);

  // Golden celebration flash light (pulses brightly when 3 items are forged!)
  const celebrationLight = new THREE.PointLight(0xffd966, 0, 18, 1.2);
  celebrationLight.position.set(0, 2.5, 0);
  scene.add(celebrationLight);

  // Colliders (circular props + AABB benches/tables + polar circular roundhouse wall)
  const circleColliders: ColliderCircle[] = [];
  const boxColliders: ColliderBox[] = [];

  // =========================================================================
  // 1. GRASSY VILLAGE CLEARING & NATURAL OUTDOOR PERIMETER (No Floating Void)
  // =========================================================================
  const meadowGround = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(42, 40)), grassMat);
  meadowGround.rotation.x = -Math.PI / 2;
  meadowGround.position.y = -0.02;
  scene.add(meadowGround);

  // Packed-earth roundhouse floor + worn doorway path extending into the clearing
  const indoorFloor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(6.15, 32)), earthMat);
  indoorFloor.rotation.x = -Math.PI / 2;
  indoorFloor.position.y = 0.0;
  scene.add(indoorFloor);

  const entryPath = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.1, 6.2)), earthMat);
  entryPath.rotation.x = -Math.PI / 2;
  entryPath.position.set(0, 0.005, 8.6);
  scene.add(entryPath);

  // Natural perimeter: Irish oak/pine trees & rustic split-rail fence framing the village clearing
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 2.8, 7));
  const foliageGeo = trackGeo(new THREE.ConeGeometry(1.7, 3.8, 8));
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x264d24,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const treeCoords: Array<[number, number, number]> = [
    [-9.5, 10.5, 1.1],
    [-6.2, 13.8, 1.0],
    [-2.5, 15.2, 1.25],
    [2.8, 15.0, 1.15],
    [6.8, 13.4, 1.05],
    [9.8, 9.8, 1.2],
    [-11.0, 4.5, 1.3],
    [11.0, 4.2, 1.25],
    [-10.2, -3.5, 1.15],
    [10.2, -3.8, 1.15],
    [0, -11.5, 1.35],
  ];
  treeCoords.forEach(([tx, tz, sc]) => {
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(trunkGeo, timberMat);
    trunk.position.y = 1.4 * sc;
    trunk.scale.setScalar(sc);
    t.add(trunk);
    const crown1 = new THREE.Mesh(foliageGeo, foliageMat);
    crown1.position.y = 3.5 * sc;
    crown1.scale.setScalar(sc);
    t.add(crown1);
    const crown2 = new THREE.Mesh(foliageGeo, foliageMat);
    crown2.position.y = 4.9 * sc;
    crown2.scale.set(sc * 0.78, sc * 0.78, sc * 0.78);
    t.add(crown2);
    scene.add(t);
  });

  // Low timber fence posts framing the clearing outside (prevents walking into distant fog)
  const fencePostGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 6));
  const fenceRailGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.09, 0.09));
  for (let i = 0; i < 16; i++) {
    const ang = -Math.PI * 0.42 + (i / 15) * Math.PI * 0.84;
    const fx = Math.sin(ang) * 12.6;
    const fz = Math.cos(ang) * 12.6;
    const post = new THREE.Mesh(fencePostGeo, timberMat);
    post.position.set(fx, 0.55, fz);
    scene.add(post);
    if (i < 15) {
      const ang2 = -Math.PI * 0.42 + ((i + 1) / 15) * Math.PI * 0.84;
      const mx = (fx + Math.sin(ang2) * 12.6) * 0.5;
      const mz = (fz + Math.cos(ang2) * 12.6) * 0.5;
      const rail = new THREE.Mesh(fenceRailGeo, timberMat);
      rail.position.set(mx, 0.82, mz);
      rail.rotation.y = Math.atan2(Math.sin(ang2) * 12.6 - fx, Math.cos(ang2) * 12.6 - fz) + Math.PI / 2;
      scene.add(rail);
    }
  }

  // =========================================================================
  // 2. CIRCULAR WATTLE-AND-DAUB ROUNDHOUSE, WIDE DOORWAY, POSTS & THATCH ROOF
  // =========================================================================
  const wallSegments = 24;
  const segArc = (Math.PI * 2) / wallSegments;
  const segWidth = 2 * WALL_R * Math.tan(segArc * 0.5) + 0.08;
  const wallPanelGeo = trackGeo(new THREE.BoxGeometry(segWidth, 2.55, 0.36));
  const wallPlinthGeo = trackGeo(new THREE.BoxGeometry(segWidth + 0.04, 0.32, 0.48));

  for (let i = 0; i < wallSegments; i++) {
    const ang = (i + 0.5) * segArc;
    const wx = Math.sin(ang) * WALL_R;
    const wz = Math.cos(ang) * WALL_R;

    // Leave a generous wide doorway opening facing South (+Z, |wx| < 1.55)
    if (wz > 4.5 && Math.abs(wx) < 1.65) continue;

    const panel = new THREE.Mesh(wallPanelGeo, wattleMat);
    panel.position.set(wx, 1.28, wz);
    panel.rotation.y = ang;
    scene.add(panel);

    const plinth = new THREE.Mesh(wallPlinthGeo, stoneMat);
    plinth.position.set(wx, 0.16, wz);
    plinth.rotation.y = ang;
    scene.add(plinth);
  }

  // Wide Unobstructed Timber Doorway Frame & Thatched Porch Awning (X = ±1.62, Z = +5.92)
  const doorPostGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 2.65, 8));
  const leftDoorPost = new THREE.Mesh(doorPostGeo, timberMat);
  leftDoorPost.position.set(-1.62, 1.32, 5.88);
  scene.add(leftDoorPost);
  const rightDoorPost = new THREE.Mesh(doorPostGeo, timberMat);
  rightDoorPost.position.set(1.62, 1.32, 5.88);
  scene.add(rightDoorPost);

  // Outer porch posts + heavy carved timber lintel + sloping thatched porch canopy
  const porchPostL = new THREE.Mesh(doorPostGeo, timberMat);
  porchPostL.position.set(-1.68, 1.24, 6.9);
  scene.add(porchPostL);
  const porchPostR = new THREE.Mesh(doorPostGeo, timberMat);
  porchPostR.position.set(1.68, 1.24, 6.9);
  scene.add(porchPostR);
  circleColliders.push({ x: -1.68, z: 6.9, r: 0.22 }, { x: 1.68, z: 6.9, r: 0.22 });

  const doorLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.28, 1.35)), timberMat);
  doorLintel.position.set(0, 2.52, 6.38);
  scene.add(doorLintel);

  const porchCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.1, 0.24, 1.7)), thatchMat);
  porchCanopy.position.set(0, 2.74, 6.45);
  porchCanopy.rotation.x = 0.22;
  scene.add(porchCanopy);

  // Inner Structural Ring of 10 Sturdy Vertical Oak Support Posts + Ring Beam
  const innerPostGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 3.15, 8));
  const innerRingR = 4.15;
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const px = Math.sin(ang) * innerRingR;
    const pz = Math.cos(ang) * innerRingR;
    // Skip the single south post directly in the doorway entrance sightline
    if (pz > 3.6 && Math.abs(px) < 1.3) continue;

    const post = new THREE.Mesh(innerPostGeo, timberMat);
    post.position.set(px, 1.58, pz);
    scene.add(post);
    circleColliders.push({ x: px, z: pz, r: 0.2 });
  }

  // Heavy circular oak ring beam carried by the vertical oak posts
  const ringBeam = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(innerRingR, 0.15, 8, 28)),
    timberMat
  );
  ringBeam.rotation.x = Math.PI / 2;
  ringBeam.position.y = 3.12;
  scene.add(ringBeam);

  // Tall Conical Thatched Roof with Central Open Smoke Hole (Y = 2.15 to 6.25)
  const thatchRoof = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.76, 6.95, 4.15, 28, 1, true)),
    thatchMat
  );
  thatchRoof.position.y = 4.22;
  scene.add(thatchRoof);

  // Timber smoke-hole collar ring at the peak of the conical roof
  const smokeCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.78, 0.12, 8, 18)),
    timberMat
  );
  smokeCollar.rotation.x = Math.PI / 2;
  smokeCollar.position.y = 6.22;
  scene.add(smokeCollar);

  // 16 Visible Converging Wooden Rafters sloping from the wall top to the smoke-hole ring!
  const rafterCount = 16;
  const rafterLen = Math.hypot(6.1 - 0.78, 6.22 - 2.42);
  const rafterGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.085, rafterLen, 6));
  const rafterTilt = Math.atan2(6.1 - 0.78, 6.22 - 2.42);
  for (let i = 0; i < rafterCount; i++) {
    const ang = (i / rafterCount) * Math.PI * 2;
    const midR = (6.1 + 0.78) * 0.5;
    const midY = (2.42 + 6.22) * 0.5;
    const rafterPivot = new THREE.Group();
    rafterPivot.rotation.y = ang;
    const rafter = new THREE.Mesh(rafterGeo, timberMat);
    rafter.position.set(0, midY, midR);
    rafter.rotation.x = -rafterTilt;
    rafterPivot.add(rafter);
    scene.add(rafterPivot);
  }

  // =========================================================================
  // 3. CENTREPIECE: STONE-RINGED HEARTH, FLICKERING 3D FIRE, TRIPOD & CAULDRON
  // =========================================================================
  const hearthGroup = new THREE.Group();
  const hearthStoneGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 1));
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const st = new THREE.Mesh(hearthStoneGeo, stoneMat);
    st.position.set(Math.cos(ang) * 1.02, 0.16, Math.sin(ang) * 1.02);
    st.scale.set(1.15, 0.72, 1.0);
    st.rotation.y = ang;
    hearthGroup.add(st);
  }

  // Glowing ember bed + crossed charred peat logs
  const emberBedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1808,
      emissive: new THREE.Color(0xff520a),
      emissiveIntensity: 1.4,
      roughness: 0.9,
    })
  );
  const emberBed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.9, 0.1, 14)), emberBedMat);
  emberBed.position.y = 0.05;
  hearthGroup.add(emberBed);

  const logGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.92, 7));
  for (let l = 0; l < 4; l++) {
    const log = new THREE.Mesh(logGeo, timberMat);
    log.rotation.z = Math.PI / 2 - 0.16;
    log.rotation.y = (l / 4) * Math.PI;
    log.position.y = 0.16;
    hearthGroup.add(log);
  }

  // Multi-layered flickering 3D hearth flames
  const fireOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff620f,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const fireMidMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffb326,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const fireCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff5b8,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const flameOuter = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.42, 0.85, 8)), fireOuterMat);
  flameOuter.position.y = 0.52;
  hearthGroup.add(flameOuter);
  const flameMid = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.68, 7)), fireMidMat);
  flameMid.position.y = 0.48;
  hearthGroup.add(flameMid);
  const flameCore = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.48, 6)), fireCoreMat);
  flameCore.position.y = 0.4;
  hearthGroup.add(flameCore);

  // Forged-iron Tripod suspending the Hanging Bronze Cauldron
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 2.38, 6));
  for (let t = 0; t < 3; t++) {
    const ang = (t / 3) * Math.PI * 2 + 0.4;
    const legPivot = new THREE.Group();
    legPivot.rotation.y = ang;
    const leg = new THREE.Mesh(legGeo, ironMat);
    leg.position.set(0, 1.12, 0.54);
    leg.rotation.x = -0.42;
    legPivot.add(leg);
    hearthGroup.add(legPivot);
  }
  const tripodChain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6)), ironMat);
  tripodChain.position.y = 1.85;
  hearthGroup.add(tripodChain);

  // Composite Hanging Bronze Cauldron (LatheGeometry belly + flared rim + handles)
  const cauldronPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.04),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.4, 0.44),
    new THREE.Vector2(0.35, 0.56),
    new THREE.Vector2(0.41, 0.62),
    new THREE.Vector2(0.34, 0.62),
    new THREE.Vector2(0.31, 0.5),
  ];
  const cauldronGeo = trackGeo(new THREE.LatheGeometry(cauldronPts, 20));
  const hangingCauldron = new THREE.Mesh(cauldronGeo, bronzeMat);
  hangingCauldron.position.y = 0.94;
  hearthGroup.add(hangingCauldron);

  const handleGeo = trackGeo(new THREE.TorusGeometry(0.09, 0.02, 6, 12));
  const handleL = new THREE.Mesh(handleGeo, ironMat);
  handleL.position.set(-0.4, 1.48, 0);
  hearthGroup.add(handleL);
  const handleR = new THREE.Mesh(handleGeo, ironMat);
  handleR.position.set(0.4, 1.48, 0);
  hearthGroup.add(handleR);

  scene.add(hearthGroup);
  circleColliders.push({ x: 0, z: 0, r: 1.28 });

  // Rising Pixel-Style Ember & Smoke Particles drifting toward the central smoke hole
  const EMBER_COUNT = 52;
  const emberPos = new Float32Array(EMBER_COUNT * 3);
  const emberSeed = new Float32Array(EMBER_COUNT);
  for (let i = 0; i < EMBER_COUNT; i++) {
    emberPos[i * 3] = (Math.random() - 0.5) * 0.7;
    emberPos[i * 3 + 1] = 0.35 + Math.random() * 4.8;
    emberPos[i * 3 + 2] = (Math.random() - 0.5) * 0.7;
    emberSeed[i] = Math.random() * Math.PI * 2;
  }
  const emberGeo = trackGeo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.14,
      map: textures.emberParticle,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  scene.add(emberPoints);

  const SMOKE_COUNT = 38;
  const smokePos = new Float32Array(SMOKE_COUNT * 3);
  const smokeSeed = new Float32Array(SMOKE_COUNT);
  for (let i = 0; i < SMOKE_COUNT; i++) {
    smokePos[i * 3] = (Math.random() - 0.5) * 0.65;
    smokePos[i * 3 + 1] = 1.6 + Math.random() * 5.2;
    smokePos[i * 3 + 2] = (Math.random() - 0.5) * 0.65;
    smokeSeed[i] = Math.random() * Math.PI * 2;
  }
  const smokeGeo = trackGeo(new THREE.BufferGeometry());
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smokeMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.38,
      map: textures.smokeParticle,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const smokePoints = new THREE.Points(smokeGeo, smokeMat);
  smokePoints.frustumCulled = false;
  scene.add(smokePoints);

  // =========================================================================
  // 4. INTERIOR PROPS: ANVIL, FORGE, BENCHES, CRATES, SHELVES & CELTIC SHIELDS
  // =========================================================================
  // 5 Painted Celtic Round Shields mounted along the wattle-and-daub wall
  const shieldGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20));
  const shieldBossGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
  [-2.4, -1.35, 0.0, 1.35, 2.4].forEach((ang) => {
    const sg = new THREE.Group();
    const r = WALL_R - 0.22;
    sg.position.set(Math.sin(ang) * r, 1.68, Math.cos(ang) * r);
    sg.rotation.y = ang + Math.PI;
    const face = new THREE.Mesh(shieldGeo, shieldMat);
    face.rotation.x = Math.PI / 2;
    sg.add(face);
    const boss = new THREE.Mesh(shieldBossGeo, ironMat);
    boss.position.z = 0.04;
    sg.add(boss);
    scene.add(sg);
  });

  // Blacksmith's Anvil on Oak Stump (-3.95, -1.95) & Glowing Forge Brazier (-4.35, -2.75)
  const anvilGroup = new THREE.Group();
  anvilGroup.position.set(-3.95, 0, -1.95);
  const stump = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.56, 10)), timberMat);
  stump.position.y = 0.28;
  anvilGroup.add(stump);
  const anvilBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.16, 0.28)), ironMat);
  anvilBase.position.y = 0.64;
  anvilGroup.add(anvilBase);
  const anvilTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.16, 0.26)), ironMat);
  anvilTop.position.y = 0.8;
  anvilGroup.add(anvilTop);
  const anvilHorn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.34, 8)), ironMat);
  anvilHorn.rotation.z = Math.PI / 2;
  anvilHorn.position.set(-0.46, 0.8, 0);
  anvilGroup.add(anvilHorn);
  scene.add(anvilGroup);
  circleColliders.push({ x: -3.95, z: -1.95, r: 0.55 });

  // Glowing Forge Brazier
  const brazier = new THREE.Group();
  brazier.position.set(-4.35, 0, -2.75);
  const brazBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.34, 0.72, 10)), stoneMat);
  brazBody.position.y = 0.36;
  brazier.add(brazBody);
  const brazCoals = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 10)), emberBedMat);
  brazCoals.position.y = 0.74;
  brazier.add(brazCoals);
  scene.add(brazier);
  circleColliders.push({ x: -4.35, z: -2.75, r: 0.6 });

  // Helper to build a sturdy oak bench / crate / shelf stand for each of the 6 puzzle items
  const buildTimberStand = (x: number, z: number, rotY: number, kind: 'crate' | 'bench' | 'shelf') => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    if (kind === 'crate') {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.72, 0.72)), timberMat);
      box.position.y = 0.36;
      g.add(box);
      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.08, 0.76)), ironMat);
      trim.position.y = 0.68;
      g.add(trim);
    } else if (kind === 'bench') {
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.12, 0.58)), timberMat);
      top.position.y = 0.68;
      g.add(top);
      const legL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.68, 0.48)), timberMat);
      legL.position.set(-0.55, 0.34, 0);
      g.add(legL);
      const legR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.68, 0.48)), timberMat);
      legR.position.set(0.55, 0.34, 0);
      g.add(legR);
    } else {
      // Wooden shelf stand
      const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.25, 0.1)), timberMat);
      back.position.set(0, 0.62, -0.25);
      g.add(back);
      const shelfTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.1, 0.56)), timberMat);
      shelfTop.position.y = 0.72;
      g.add(shelfTop);
      const shelfLow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.08, 0.52)), timberMat);
      shelfLow.position.y = 0.28;
      g.add(shelfLow);
    }
    scene.add(g);
    circleColliders.push({ x, z, r: 0.62 });
  };

  // =========================================================================
  // 5. DOOM-STYLE PIXEL-ART BILLBOARD NPCs + CARVED DOORWAY LORE TABLET
  // =========================================================================
  const interactables: WorldInteractable[] = [];

  const addNpcSprite = (
    id: string,
    label: string,
    tex: THREE.CanvasTexture,
    x: number,
    z: number
  ) => {
    const spMat = trackMat(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.15,
      })
    );
    const sprite = new THREE.Sprite(spMat);
    sprite.position.set(x, 0.94, z);
    sprite.scale.set(1.38, 1.72, 1);
    scene.add(sprite);

    // Subtle grounded contact shadow beneath each Doom-style NPC
    const shadow = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.42, 16)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x0b0805,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        })
      )
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, 0.015, z);
    scene.add(shadow);

    circleColliders.push({ x, z, r: 0.44 });
    interactables.push({
      kind: 'npc',
      id,
      label,
      buttonText: 'TALK',
      x,
      y: 1.1,
      z,
      dialogue: DIALOGUES[id],
    });
    return sprite;
  };

  const blacksmithSprite = addNpcSprite(
    'blacksmith',
    'CELTIC BLACKSMITH',
    textures.blacksmithSprite,
    -3.25,
    -2.65
  );
  const cookSprite = addNpcSprite('cook', 'HEARTH COOK', textures.cookSprite, 3.25, -2.45);

  // Carved wooden/stone lore tablet beside the doorway (freestanding, zero clipping)
  const tabletMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tablet.map,
      bumpMap: textures.tablet.bumpMap,
      bumpScale: 0.1,
      emissiveMap: textures.tablet.emissiveMap,
      emissive: new THREE.Color(0xffb833),
      emissiveIntensity: 0.9,
      roughness: 0.82,
    })
  );
  const tabletGroup = new THREE.Group();
  tabletGroup.position.set(-2.3, 0, 4.7);
  tabletGroup.rotation.y = 0.52;
  const tabBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.2, 0.34)), stoneMat);
  tabBase.position.y = 0.1;
  tabletGroup.add(tabBase);
  const tabBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 1.14, 0.16)), tabletMat);
  tabBody.position.y = 0.78;
  tabletGroup.add(tabBody);
  const tabGlow = new THREE.PointLight(0xffb440, 0.85, 3.2, 2.0);
  tabGlow.position.set(0, 0.95, 0.26);
  tabletGroup.add(tabGlow);
  scene.add(tabletGroup);
  circleColliders.push({ x: -2.3, z: 4.7, r: 0.48 });

  interactables.push({
    kind: 'tablet',
    id: 'door_tablet',
    label: 'ROUNDHOUSE LORE TABLET',
    buttonText: 'READ',
    x: -2.3,
    y: 0.92,
    z: 4.7,
    dialogue: DIALOGUES.door_tablet,
  });

  // Pulsing golden STEP 1 beacon above the doorway Lore Tablet + shimmering seal in front of central hearth
  const briefingVisual = createBriefingVisual3D({
    beaconPos: { x: -2.3, y: 0, z: 4.7 },
    sealPos: { x: 0, y: 1.5, z: 2.6, width: 3.8, height: 2.8 },
  });
  scene.add(briefingVisual.group);

  // =========================================================================
  // 6. SIX GLOWING DEDUCTION PUZZLE ITEMS (3 Historically Accurate + 3 Decoys)
  // =========================================================================
  const collectibles: CollectibleObj[] = [];

  const itemSpecs: Array<{
    id: RoundhouseItemId;
    name: string;
    isCorrect: boolean;
    correctionMessage?: string;
    x: number;
    z: number;
    rotY: number;
    stand: 'crate' | 'bench' | 'shelf';
    propColor: number;
    propMetal: number;
  }> = [
    {
      id: 'copper_ore',
      name: 'COPPER ORE',
      isCorrect: true,
      x: -4.75,
      z: -0.45,
      rotY: Math.PI / 2,
      stand: 'crate',
      propColor: 0xd96b27,
      propMetal: 0.72,
    },
    {
      id: 'tin_ingot',
      name: 'TIN INGOT',
      isCorrect: true,
      x: -2.4,
      z: -4.55,
      rotY: 0.42,
      stand: 'shelf',
      propColor: 0xb2c8db,
      propMetal: 0.85,
    },
    {
      id: 'oats_sheaf',
      name: 'OATS SHEAF',
      isCorrect: true,
      x: 4.75,
      z: -0.35,
      rotY: -Math.PI / 2,
      stand: 'bench',
      propColor: 0xe8bc3c,
      propMetal: 0.05,
    },
    {
      id: 'potatoes',
      name: 'POTATOES',
      isCorrect: false,
      correctionMessage:
        "POTATOES DIDN'T REACH IRELAND FROM THE AMERICAS FOR ANOTHER 1,500 YEARS! (-1 HEART)",
      x: 4.05,
      z: 2.6,
      rotY: -0.95,
      stand: 'crate',
      propColor: 0xa67947,
      propMetal: 0.02,
    },
    {
      id: 'gold_coin',
      name: 'GOLD COIN',
      isCorrect: false,
      correctionMessage:
        "IRON AGE IRISH CELTS TRADED CATTLE, GRAIN & TORCS — THEY DIDN'T MINT GOLD COINS! (-1 HEART)",
      x: 2.35,
      z: -4.55,
      rotY: -0.42,
      stand: 'shelf',
      propColor: 0xffd23f,
      propMetal: 0.92,
    },
    {
      id: 'corn_cob',
      name: 'CORN COB',
      isCorrect: false,
      correctionMessage:
        "SWEETCORN CAME FROM THE AMERICAS AND HADN'T ARRIVED IN IRELAND YET! (-1 HEART)",
      x: -4.1,
      z: 2.55,
      rotY: 0.95,
      stand: 'bench',
      propColor: 0xf4d43b,
      propMetal: 0.04,
    },
  ];

  const glowRingGeo = trackGeo(new THREE.RingGeometry(0.18, 0.28, 18));
  const glowRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe074,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  itemSpecs.forEach((spec) => {
    buildTimberStand(spec.x, spec.z, spec.rotY, spec.stand);

    const g = new THREE.Group();
    const baseY = 0.86;
    g.position.set(spec.x, baseY, spec.z);

    // Subtle glowing ring on the crate/bench surface
    const ring = new THREE.Mesh(glowRingGeo, glowRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.1;
    g.add(ring);

    // Sculpted 3D base prop matching the item
    const propMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.propColor,
        roughness: spec.propMetal > 0.5 ? 0.26 : 0.78,
        metalness: spec.propMetal,
        emissive: new THREE.Color(spec.propColor),
        emissiveIntensity: 0.16,
      })
    );
    const propGeo =
      spec.id === 'tin_ingot'
        ? trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.18))
        : spec.id === 'oats_sheaf' || spec.id === 'corn_cob'
        ? trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.34, 8))
        : spec.id === 'gold_coin'
        ? trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16))
        : trackGeo(new THREE.DodecahedronGeometry(0.16, 0));
    const propMesh = new THREE.Mesh(propGeo, propMat);
    propMesh.position.y = 0.04;
    g.add(propMesh);

    // Crisp Doom-style pixel-art floating billboard icon directly above the 3D prop!
    const spMat = trackMat(
      new THREE.SpriteMaterial({
        map: textures.itemSprites[spec.id],
        transparent: true,
        alphaTest: 0.05,
      })
    );
    const sprite = new THREE.Sprite(spMat);
    sprite.position.y = 0.44;
    sprite.scale.set(0.68, 0.68, 1);
    g.add(sprite);

    scene.add(g);
    collectibles.push({
      id: spec.id,
      name: spec.name,
      isCorrect: spec.isCorrect,
      correctionMessage: spec.correctionMessage,
      x: spec.x,
      y: baseY + 0.35,
      z: spec.z,
      group: g,
      sprite,
      collected: false,
      baseY,
    });
  });

  // =========================================================================
  // 7. SPINNING 3D "BRONZE CAULDRON" RELIC (Spawns Above Central Hearth!)
  // =========================================================================
  const relicGroup = new THREE.Group();
  relicGroup.position.set(0, 1.35, 0);
  relicGroup.visible = false;

  const relicBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc84a,
      emissive: new THREE.Color(0xe07b10),
      emissiveIntensity: 1.05,
      roughness: 0.18,
      metalness: 0.94,
    })
  );
  const relicBowl = new THREE.Mesh(cauldronGeo, relicBronzeMat);
  relicBowl.scale.setScalar(0.82);
  relicBowl.position.y = -0.24;
  relicGroup.add(relicBowl);

  const relicHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.52, 0.032, 8, 28)),
    relicBronzeMat
  );
  relicGroup.add(relicHalo);

  const relicPointLight = new THREE.PointLight(0xffd252, 6.0, 9.0, 1.5);
  relicGroup.add(relicPointLight);
  scene.add(relicGroup);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // =========================================================================
  // GAMEPLAY STATE & SMOOTH COLLISION
  // =========================================================================
  const player = {
    x: 0.0,
    z: 10.2,
    yaw: 0.0,
    pitch: -0.02,
    bobPhase: 0.0,
  };

  let collectedCorrect: RoundhouseItemId[] = [];
  let forged = false;
  let relicCollected = false;
  let forgeFlashIntensity = 0;
  let relicRiseY = 1.35;

  const resolveCollision = (rawX: number, rawZ: number) => {
    let x = rawX;
    let z = rawZ;

    for (let pass = 0; pass < 3; pass++) {
      // 1. Keep player within grassy clearing perimeter (outside fence)
      const distFromCenter = Math.hypot(x, z);
      if (distFromCenter > 11.8) {
        const s = 11.8 / distFromCenter;
        x *= s;
        z *= s;
      }

      // 2. Circular wattle-and-daub roundhouse wall (radius 6.0m) with wide South doorway (|x| < 1.38, z > 4.2)
      const inDoorGap = z > 4.1 && Math.abs(x) < DOOR_HALF_W - PLAYER_RADIUS * 0.35;
      const rNow = Math.hypot(x, z);
      const innerLimit = WALL_R - 0.22 - PLAYER_RADIUS;
      const outerLimit = WALL_R + 0.22 + PLAYER_RADIUS;
      if (!inDoorGap && rNow > innerLimit && rNow < outerLimit) {
        const targetR = rNow < WALL_R ? innerLimit : outerLimit;
        const scale = targetR / Math.max(0.001, rNow);
        x *= scale;
        z *= scale;
      }

      // 3. Doorway jamb posts at (±1.62, 5.88) so walking straight through is smooth
      for (const jambX of [-1.62, 1.62]) {
        const dx = x - jambX;
        const dz = z - 5.88;
        const d = Math.hypot(dx, dz);
        const minD = 0.22 + PLAYER_RADIUS;
        if (d < minD && d > 0.0001) {
          x = jambX + (dx / d) * minD;
          z = 5.88 + (dz / d) * minD;
        }
      }

      // 4. Solid circular props (hearth, oak posts, NPCs, anvil, forge, benches, crates)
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

      // 5. Optional box colliders
      for (const box of boxColliders) {
        const cx = Math.max(box.minX, Math.min(x, box.maxX));
        const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
        const dx = x - cx;
        const dz = z - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < PLAYER_RADIUS * PLAYER_RADIUS && dSq > 1e-6) {
          const d = Math.sqrt(dSq);
          const push = PLAYER_RADIUS - d;
          x += (dx / d) * push;
          z += (dz / d) * push;
        }
      }
    }

    return { x, z };
  };

  const getFocusedTarget = (): RoundhouseFocusedTarget | null => {
    camera.getWorldDirection(_camForward);
    let bestScore = -1;
    let best: RoundhouseFocusedTarget | null = null;

    // 1. Spinning 3D Bronze Cauldron Relic above the central hearth
    if (forged && !relicCollected) {
      const dist = Math.hypot(0 - player.x, 0 - player.z);
      if (dist <= 3.35) {
        _toTarget.set(-player.x, relicRiseY - EYE_HEIGHT, -player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.44 || dist < 2.2) {
          return {
            kind: 'relic',
            id: 'hearth_cauldron',
            label: 'BRONZE CAULDRON RELIC',
            buttonText: 'COLLECT',
          };
        }
      }
    }

    // 2. Central Hearth Cauldron OR Blacksmith's Anvil once all 3 accurate items are collected!
    if (collectedCorrect.length === 3 && !forged) {
      const deliverySpots = [
        { x: 0, y: 1.35, z: 0, label: 'CENTRAL HEARTH CAULDRON' },
        { x: -3.95, y: 0.9, z: -1.95, label: "BLACKSMITH'S ANVIL" },
      ];
      for (const spot of deliverySpots) {
        const dist = Math.hypot(spot.x - player.x, spot.z - player.z);
        if (dist <= 3.05) {
          _toTarget.set(spot.x - player.x, spot.y - EYE_HEIGHT, spot.z - player.z).normalize();
          const dot = _camForward.dot(_toTarget);
          if (dot > 0.5 || dist < 2.1) {
            return {
              kind: 'hearth',
              id: 'forge_deliver',
              label: `DELIVER TO ${spot.label}`,
              buttonText: 'FORGE!',
            };
          }
        }
      }
    }

    // 3. The 6 glowing deduction puzzle items on crates, shelves & benches
    for (const item of collectibles) {
      if (item.collected) continue;
      const dist = Math.hypot(item.x - player.x, item.z - player.z);
      if (dist <= 2.95) {
        _toTarget.set(item.x - player.x, item.y - EYE_HEIGHT, item.z - player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.58 || dist < 1.65) {
          const score = dot * 2.2 - dist * 0.25;
          if (score > bestScore) {
            bestScore = score;
            best = {
              kind: 'item',
              id: item.id,
              label: item.name,
              buttonText: 'TAKE',
              itemId: item.id,
            };
          }
        }
      }
    }

    // 4. Doom-style NPCs (Blacksmith, Hearth Cook) & Carved Doorway Lore Tablet
    for (const obj of interactables) {
      const dist = Math.hypot(obj.x - player.x, obj.z - player.z);
      if (dist <= 3.35) {
        _toTarget.set(obj.x - player.x, obj.y - EYE_HEIGHT, obj.z - player.z).normalize();
        const dot = _camForward.dot(_toTarget);
        if (dot > 0.54 || dist < 1.85) {
          const score = dot * 2.0 - dist * 0.24;
          if (score > bestScore) {
            bestScore = score;
            const activeDialogue =
              forged && obj.id === 'blacksmith'
                ? DIALOGUES.blacksmith_complete
                : forged && obj.id === 'cook'
                ? DIALOGUES.cook_complete
                : obj.dialogue;
            best = {
              kind: obj.kind,
              id: obj.id,
              label: obj.label,
              buttonText: obj.buttonText,
              dialogue: activeDialogue,
            };
          }
        }
      }
    }

    return best;
  };

  const pickupItem = (itemId: RoundhouseItemId): ItemPickupResult => {
    const item = collectibles.find((c) => c.id === itemId);
    if (!item || item.collected) {
      return {
        status: 'ignored',
        itemName: '',
        collectedCorrectIds: [...collectedCorrect],
        readyToForge: collectedCorrect.length === 3,
      };
    }

    if (item.isCorrect) {
      item.collected = true;
      item.group.visible = false;
      collectedCorrect = [...collectedCorrect, item.id];
      return {
        status: 'correct',
        itemName: item.name,
        collectedCorrectIds: [...collectedCorrect],
        readyToForge: collectedCorrect.length === 3,
      };
    } else {
      return {
        status: 'decoy',
        itemName: item.name,
        correctionMessage: item.correctionMessage,
        collectedCorrectIds: [...collectedCorrect],
        readyToForge: collectedCorrect.length === 3,
      };
    }
  };

  const triggerForge = () => {
    if (collectedCorrect.length < 3 || forged) return false;
    forged = true;
    forgeFlashIntensity = 36.0;
    relicGroup.visible = true;
    relicRiseY = 1.32;
    return true;
  };

  const collectRelic = () => {
    if (!forged || relicCollected) return false;
    relicCollected = true;
    relicGroup.visible = false;
    return true;
  };

  const resetRoom = () => {
    collectedCorrect = [];
    forged = false;
    relicCollected = false;
    forgeFlashIntensity = 0;
    relicRiseY = 1.35;
    relicGroup.visible = false;
    for (const item of collectibles) {
      item.collected = false;
      item.group.visible = true;
    }
    player.x = 0.0;
    player.z = 10.2;
    player.yaw = 0.0;
    player.pitch = -0.02;
    player.bobPhase = 0;
    briefingVisual.setUnlocked(false);
  };

  const update = (dt: number, elapsed: number, isMoving: boolean) => {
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

    camera.position.set(player.x, EYE_HEIGHT + bobOffset, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    // Warm flickering central hearth fire & forge brazier light
    const flick = Math.sin(elapsed * 9.2) * 0.9 + Math.sin(elapsed * 18.4) * 0.45;
    hearthLight.intensity = 12.2 + flick;
    forgeLight.intensity = 3.8 + Math.sin(elapsed * 11.4 + 1.1) * 0.55;

    flameOuter.scale.set(1.0 - flick * 0.04, 1.0 + flick * 0.14, 1.0 - flick * 0.04);
    flameMid.scale.set(1.0, 1.0 + Math.sin(elapsed * 13.0) * 0.16, 1.0);
    flameCore.scale.set(1.0, 1.0 + Math.cos(elapsed * 16.0) * 0.14, 1.0);

    // Subtle idle bounce on the 2 Doom-style pixel NPCs
    blacksmithSprite.position.y = 0.94 + Math.sin(elapsed * 3.1) * 0.025;
    cookSprite.position.y = 0.94 + Math.sin(elapsed * 3.4 + 1.4) * 0.025;
    tabletMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 2.5) * 0.2;

    // Bobbing & rotating glowing collectibles
    for (let i = 0; i < collectibles.length; i++) {
      const c = collectibles[i];
      if (c.collected) continue;
      c.sprite.position.y = 0.46 + Math.sin(elapsed * 3.0 + i * 1.1) * 0.055;
      c.group.children[1].rotation.y += dt * 0.85;
    }

    // Warm golden forge flash decay + rising spinning 3D Bronze Cauldron Relic
    if (forgeFlashIntensity > 0.1) {
      forgeFlashIntensity = THREE.MathUtils.damp(forgeFlashIntensity, 0, 2.4, dt);
    }
    celebrationLight.intensity = forged ? 4.5 + forgeFlashIntensity : 0;

    if (forged && !relicCollected) {
      relicRiseY = THREE.MathUtils.damp(relicRiseY, 1.92, 2.8, dt);
      relicGroup.position.y = relicRiseY + Math.sin(elapsed * 3.4) * 0.06;
      relicGroup.rotation.y += dt * 1.6;
      relicHalo.rotation.x = elapsed * 1.8;
    }

    // Rising pixel-style ember sparks & woodsmoke particles up toward central smoke hole
    const eAttr = emberGeo.attributes.position as THREE.BufferAttribute;
    const eArr = eAttr.array as Float32Array;
    for (let i = 0; i < EMBER_COUNT; i++) {
      const seed = emberSeed[i];
      eArr[i * 3] += Math.sin(elapsed * 2.2 + seed) * dt * 0.14;
      eArr[i * 3 + 1] += dt * (0.62 + (i % 5) * 0.1);
      eArr[i * 3 + 2] += Math.cos(elapsed * 1.9 + seed) * dt * 0.14;
      if (eArr[i * 3 + 1] > 5.8) {
        eArr[i * 3] = (Math.random() - 0.5) * 0.6;
        eArr[i * 3 + 1] = 0.35;
        eArr[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
      }
    }
    eAttr.needsUpdate = true;

    const sAttr = smokeGeo.attributes.position as THREE.BufferAttribute;
    const sArr = sAttr.array as Float32Array;
    for (let i = 0; i < SMOKE_COUNT; i++) {
      const seed = smokeSeed[i];
      sArr[i * 3] += Math.sin(elapsed * 0.9 + seed) * dt * 0.08;
      sArr[i * 3 + 1] += dt * (0.45 + (i % 4) * 0.08);
      if (sArr[i * 3 + 1] > 6.6) {
        sArr[i * 3] = (Math.random() - 0.5) * 0.45;
        sArr[i * 3 + 1] = 1.65;
        sArr[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
      }
    }
    sAttr.needsUpdate = true;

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
    get collectedCorrect() {
      return collectedCorrect;
    },
    get readyToForge() {
      return collectedCorrect.length === 3 && !forged;
    },
    get forged() {
      return forged;
    },
    get relicCollected() {
      return relicCollected;
    },
    resolveCollision,
    getFocusedTarget,
    pickupItem,
    triggerForge,
    collectRelic,
    setBriefingUnlocked: briefingVisual.setUnlocked,
    resetRoom,
    update,
    resize,
    dispose,
  };
}
