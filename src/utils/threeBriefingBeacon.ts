import * as THREE from 'three';

export interface BriefingVisual3D {
  group: THREE.Group;
  setUnlocked: (unlocked: boolean) => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Creates a tall, leak-free 3D pulsing golden beacon, glowing floor halo, and bobbing
 * downward arrow directly above a required entrance NPC or Stone Tablet.
 * Keeps the rest of the 3D room completely unobstructed so the player can walk and look
 * around freely during the safe-entry phase until isTrialUnlocked becomes true.
 */
export function createBriefingVisual3D(opts: {
  beaconPos: { x: number; y: number; z: number };
  sealPos?: { x: number; y: number; z: number; width: number; height: number; rotY?: number };
}): BriefingVisual3D {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Tall Pulsing Golden Beacon directly above the Entrance NPC or Stone Tablet
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(opts.beaconPos.x, opts.beaconPos.y, opts.beaconPos.z);

  // Outer soft golden sky-pillar (4.8m tall so pupils spot it immediately from anywhere!)
  const outerColumnMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd966,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  const outerColumn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.44, 4.8, 14, 1, true)),
    outerColumnMat
  );
  outerColumn.position.y = 2.45;
  beaconGroup.add(outerColumn);

  // Crisp brighter inner golden light core
  const innerColumnMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  const innerColumn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.16, 4.6, 10, 1, true)),
    innerColumnMat
  );
  innerColumn.position.y = 2.35;
  beaconGroup.add(innerColumn);

  // Composite 3D Golden Downward Pointer Arrow (head + beveled shaft + glowing halo ring)
  const arrowGroup = new THREE.Group();
  arrowGroup.position.y = 2.28;

  const arrowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8cc28,
      emissive: 0xffb800,
      emissiveIntensity: 1.0,
      roughness: 0.22,
      metalness: 0.65,
    })
  );
  const arrowTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff4b8,
      emissive: 0xffdf55,
      emissiveIntensity: 1.15,
      roughness: 0.15,
      metalness: 0.35,
    })
  );

  const arrowHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.48, 4)), arrowMat);
  arrowHead.rotation.x = Math.PI; // Point downward toward the NPC/tablet!
  arrowHead.position.y = -0.22;
  arrowGroup.add(arrowHead);

  const arrowShaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.42, 0.16)), arrowMat);
  arrowShaft.position.y = 0.2;
  arrowGroup.add(arrowShaft);

  const arrowCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.035, 8, 16)), arrowTrimMat);
  arrowCollar.rotation.x = Math.PI / 2;
  arrowCollar.position.y = 0.02;
  arrowGroup.add(arrowCollar);
  beaconGroup.add(arrowGroup);

  // Glowing floor target rings beneath the Entrance NPC/Tablet (offset +0.04 on Y to avoid Z-fighting)
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe875,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const floorRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.58, 0.78, 28)), ringMat);
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.04;
  beaconGroup.add(floorRing);

  // Warm golden accent point light illuminating the entrance NPC/Tablet
  const beaconLight = new THREE.PointLight(0xffd24d, 3.2, 6.5, 1.8);
  beaconLight.position.y = 2.0;
  beaconGroup.add(beaconLight);

  group.add(beaconGroup);

  let isUnlocked = false;
  let dissolveAlpha = 1;

  return {
    group,
    setUnlocked(unlocked: boolean) {
      isUnlocked = unlocked;
      if (!unlocked) {
        dissolveAlpha = 1;
        group.visible = true;
        beaconLight.intensity = 3.2;
      } else {
        // Immediately hide on unlock so the beacon vanishes cleanly when the trial starts
        dissolveAlpha = 0;
        beaconLight.intensity = 0;
        group.visible = false;
      }
    },
    update(elapsed: number, _dt: number) {
      if (isUnlocked) {
        group.visible = false;
        beaconLight.intensity = 0;
        return;
      }

      group.visible = true;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.4);
      arrowGroup.position.y = 2.28 + Math.sin(elapsed * 4.8) * 0.18;
      arrowGroup.rotation.y = elapsed * 2.0;
      arrowGroup.scale.setScalar(1);
      outerColumnMat.opacity = (0.16 + pulse * 0.14) * dissolveAlpha;
      innerColumnMat.opacity = (0.26 + pulse * 0.2) * dissolveAlpha;
      ringMat.opacity = (0.5 + pulse * 0.35) * dissolveAlpha;
      beaconLight.intensity = (2.6 + pulse * 1.4) * dissolveAlpha;
      const rScale = 0.96 + pulse * 0.14;
      floorRing.scale.set(rScale, rScale, 1);
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
