import * as THREE from 'three';
import { createBananaMesh } from './models';
import { InteractiveId } from '../types/game';

export interface ButterflyHandle {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  center: THREE.Vector3;
  phase: number;
  speed: number;
  radius: number;
}

export interface FireflyHandle {
  group: THREE.Group;
  halo: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
  coreMat: THREE.MeshBasicMaterial;
  base: THREE.Vector3;
  phase: number;
  speedX: number;
  speedY: number;
  speedZ: number;
  ampX: number;
  ampY: number;
  ampZ: number;
  twinkleSpeed: number;
}

export interface GardenHandles {
  gardenLampLights: THREE.PointLight[];
  gardenBulbMats: THREE.MeshStandardMaterial[];
  fireflies: FireflyHandle[];
  fireflySwarmLights: THREE.PointLight[];
  wateringCan: THREE.Group;
  wateringCanHome: THREE.Vector3;
  waterDroplets: THREE.Group;
  bananaBunches: THREE.Group[];
  hammockPivot: THREE.Group;
  butterflies: ButterflyHandle[];
  noseButterfly: {
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
  };
  treehouseCanopy: THREE.Group;
}

function createFireflyGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 254, 224, 1.0)');
    grad.addColorStop(0.22, 'rgba(236, 252, 145, 0.92)');
    grad.addColorStop(0.5, 'rgba(250, 204, 21, 0.42)');
    grad.addColorStop(0.8, 'rgba(190, 242, 100, 0.12)');
    grad.addColorStop(1.0, 'rgba(190, 242, 100, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function tagInteractive(obj: THREE.Object3D, id: InteractiveId) {
  obj.userData.interactiveId = id;
  obj.traverse((child) => {
    child.userData.interactiveId = id;
  });
}

export function buildConnectedGarden(
  scene: THREE.Scene,
  hitboxes: THREE.Mesh[],
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  textures: THREE.Texture[],
): GardenHandles {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const addHitbox = (id: InteractiveId, size: [number, number, number], pos: [number, number, number]) => {
    const hb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(size[0], size[1], size[2])),
      trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    hb.position.set(pos[0], pos[1], pos[2]);
    hb.layers.set(1);
    hb.userData.interactiveId = id;
    scene.add(hb);
    hitboxes.push(hb);
    return hb;
  };

  // Materials
  const grassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x62a655, roughness: 0.92 }));
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9b399, roughness: 0.85 }));
  const barkDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4427, roughness: 0.88 }));
  const barkLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb9936c, roughness: 0.82 }));
  const birchBarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.78 }));
  const plankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb87c4b, roughness: 0.62 }));
  const fenceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc99666, roughness: 0.68 }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8544, roughness: 0.75 }));
  const leafBrightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x59af57, roughness: 0.72 }));
  const blossomPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472a8, roughness: 0.65 }));
  const soilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x593a24, roughness: 0.95 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a728, roughness: 0.3, metalness: 0.7 }));
  const bananaYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 }));
  const bananaTipMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.7 }));

  // =========================================================================
  // 1. LUSH GARDEN LAWN, STEPPING STONES & WOODEN FENCE (z in [9.5, 23.8])
  // =========================================================================
  const lawn = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(19.0, 14.5)), grassMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(-15.0, 0.001, 16.7);
  lawn.receiveShadow = true;
  scene.add(lawn);

  // Garden stepping stones leading straight from open living room door (-18.25, 9.5)
  const stonePositions: [number, number][] = [
    [-18.25, 10.1],
    [-18.1, 10.9],
    [-17.8, 11.8],
    [-17.2, 12.7],
    [-16.4, 13.7],
    [-15.5, 14.6],
    [-14.6, 15.5],
    [-13.8, 16.4],
    [-12.8, 17.0],
  ];
  stonePositions.forEach(([sx, sz]) => {
    const stone = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.4, 0.03, 10)), stoneMat);
    stone.position.set(sx, 0.016, sz);
    stone.scale.set(1.15, 1, 0.85);
    stone.receiveShadow = true;
    scene.add(stone);
  });

  // Low Wooden Garden Perimeter Fence (keeping east/south open enough for nice framing)
  const buildFenceSpan = (x1: number, z1: number, x2: number, z2: number, posts: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.85, 0.12)), fenceMat);
      post.position.set(x1 + dx * t, 0.425, z1 + dz * t);
      post.castShadow = true;
      scene.add(post);
    }
    [0.32, 0.65].forEach((ry) => {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.07, len)), fenceMat);
      rail.position.set((x1 + x2) / 2, ry, (z1 + z2) / 2);
      rail.rotation.y = angle;
      scene.add(rail);
    });
  };
  buildFenceSpan(-23.8, 9.6, -23.8, 23.4, 8);
  buildFenceSpan(-23.8, 23.4, -6.2, 23.4, 10);
  buildFenceSpan(-6.2, 9.6, -6.2, 23.4, 8);
  buildFenceSpan(-11.4, 9.6, -6.2, 9.6, 3);

  // =========================================================================
  // 2. GROSSER KLETTERBAUM MIT BAUMHAUS-PLATTFORM, FENSTERN & FERNROHR
  // =========================================================================
  const treehouseGroup = new THREE.Group();
  treehouseGroup.position.set(-20.4, 0, 17.5);
  scene.add(treehouseGroup);

  // Trunk stops cleanly UNDERNEATH the treehouse wooden deck (no trunk inside the treehouse!)
  const thTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.86, 3.16, 14)), barkDarkMat);
  thTrunk.position.y = 1.58;
  thTrunk.castShadow = true;
  thTrunk.receiveShadow = true;
  treehouseGroup.add(thTrunk);

  // Sturdy diagonal tree-branch struts supporting the deck from underneath
  [
    [-0.95, 2.58, -0.85, 0.35, -0.35],
    [-0.95, 2.58, 0.85, -0.35, -0.35],
    [0.95, 2.58, -0.85, 0.35, 0.35],
    [0.95, 2.58, 0.85, -0.35, 0.35],
  ].forEach(([bx, by, bz, rx, rz]) => {
    const branch = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 1.45, 8)), barkDarkMat);
    branch.position.set(bx * 0.68, by, bz * 0.68);
    branch.rotation.set(rx, 0, rz);
    branch.castShadow = true;
    treehouseGroup.add(branch);
  });

  // Climbing ladder/pegs on east face of trunk so Monita climbs smoothly up!
  for (let i = 0; i < 6; i++) {
    const rung = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.46, 8)), plankMat);
    rung.rotation.x = Math.PI / 2;
    rung.position.set(0.7, 0.52 + i * 0.48, 0);
    treehouseGroup.add(rung);
  }

  // Canopy leaves + cabin roof crowning the treehouse (hidden automatically when Monita is up inside/on deck!)
  const treehouseCanopy = new THREE.Group();
  treehouseGroup.add(treehouseCanopy);

  const cabRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.05, 0.88, 4)), barkDarkMat);
  cabRoof.rotation.y = Math.PI / 4;
  cabRoof.position.set(-0.56, 5.18, 0);
  cabRoof.castShadow = true;
  treehouseCanopy.add(cabRoof);

  [
    [-0.2, 6.05, 0, 2.25],
    [-1.25, 5.65, -0.85, 1.45],
    [0.95, 5.55, 0.85, 1.4],
    [-0.85, 5.75, 1.15, 1.35],
  ].forEach(([cx, cy, cz, r]) => {
    const crown = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 14, 12)), leafDarkMat);
    crown.scale.set(1.15, 0.78, 1.15);
    crown.position.set(cx, cy, cz);
    crown.castShadow = true;
    treehouseCanopy.add(crown);
  });

  // Treehouse Wooden Deck Platform at y = 3.22 (top at y = 3.29)
  const thDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.48, 0.14, 3.32)), plankMat);
  thDeck.position.set(0.04, 3.22, 0);
  thDeck.castShadow = true;
  thDeck.receiveShadow = true;
  treehouseGroup.add(thDeck);

  // Cozy walkable cabin interior details (flat rug + corner pillow + warm wall lantern)
  const thRugMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.9 }));
  const thRugInnerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 }));
  const thRug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.72, 0.74, 0.018, 20)), thRugMat);
  thRug.position.set(-0.56, 3.3, 0);
  thRug.receiveShadow = true;
  const thRugCenter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.022, 16)), thRugInnerMat);
  thRugCenter.position.set(-0.56, 3.3, 0);
  thRugCenter.receiveShadow = true;
  const thCushion = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 12, 10)), blossomPinkMat);
  thCushion.scale.set(1.15, 0.45, 1.0);
  thCushion.position.set(-1.26, 3.39, -0.95);
  treehouseGroup.add(thRug, thRugCenter, thCushion);

  // Treehouse Cabin (West side x in [-1.62, 0.45]) — completely open interior with Cut-Out Windows!
  const cabinWallBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.48, 2.74)), plankMat);
  cabinWallBack.position.set(-1.62, 4.03, 0);
  treehouseGroup.add(cabinWallBack);

  // Cabin North & South Walls with Windows (left/right/bottom/top strips leaving open window hole!)
  [-1.34, 1.34].forEach((wz) => {
    const wBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.52, 0.12)), plankMat);
    wBot.position.set(-0.58, 3.55, wz);
    const wTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.36, 0.12)), plankMat);
    wTop.position.set(-0.58, 4.58, wz);
    const wPostL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.64, 0.12)), plankMat);
    wPostL.position.set(-1.35, 4.11, wz);
    const wPostR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.64, 0.12)), plankMat);
    wPostR.position.set(0.19, 4.11, wz);
    const sill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.06, 0.2)), barkDarkMat);
    sill.position.set(-0.58, 3.82, wz);
    treehouseGroup.add(wBot, wTop, wPostL, wPostR, sill);
  });

  // Cabin East Wall with wide walkable doorway (open z in [-0.73, 0.73] => world z in [16.77, 18.23])
  const cabEastS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.48, 0.62)), plankMat);
  cabEastS.position.set(0.45, 4.03, 1.04);
  const cabEastN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.48, 0.62)), plankMat);
  cabEastN.position.set(0.45, 4.03, -1.04);
  const cabDoorHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.24, 1.48)), barkDarkMat);
  cabDoorHeader.position.set(0.45, 4.65, 0);
  treehouseGroup.add(cabEastS, cabEastN, cabDoorHeader);

  // Free Open Lookout Platform Railings (East half x in [0.45, 1.72])
  [
    [1.72, 3.65, 0, 0.08, 0.75, 3.28],
    [1.09, 3.65, -1.62, 1.28, 0.75, 0.08],
    [1.09, 3.65, 1.62, 1.28, 0.75, 0.08],
  ].forEach(([rx, ry, rz, rw, rh, rd]) => {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, rh, rd)), fenceMat);
    rail.position.set(rx, ry, rz);
    treehouseGroup.add(rail);
  });

  tagInteractive(treehouseGroup, 'treehouse_climb');
  addHitbox('treehouse_climb', [2.4, 5.2, 2.8], [-20.2, 2.6, 17.5]);

  // Brass Telescope mounted on the Free Balcony Platform!
  const telescopeGroup = new THREE.Group();
  telescopeGroup.position.set(-19.15, 3.29, 16.45);
  scene.add(telescopeGroup);
  const teleStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.14, 0.78, 8)), barkDarkMat);
  teleStand.position.y = 0.39;
  const teleTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.045, 0.56, 12)), brassMat);
  teleTube.rotation.z = -Math.PI * 0.36;
  teleTube.rotation.y = 0.55;
  teleTube.position.set(0.06, 0.84, -0.05);
  telescopeGroup.add(teleStand, teleTube);
  tagInteractive(telescopeGroup, 'treehouse_telescope');
  addHitbox('treehouse_telescope', [0.75, 1.1, 0.75], [-19.15, 3.85, 16.45]);

  // =========================================================================
  // 3. GARDEN SHELF WITH CARVED BANANAS & CUTE KOALAS
  // =========================================================================
  const gShelfGroup = new THREE.Group();
  gShelfGroup.position.set(-16.1, 0, 11.15);
  scene.add(gShelfGroup);

  const gsBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 1.48, 0.06)), barkDarkMat);
  gsBack.position.set(0, 0.74, -0.22);
  gsBack.castShadow = true;
  const gsSideL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.48, 0.48)), plankMat);
  gsSideL.position.set(-0.68, 0.74, 0);
  const gsSideR = gsSideL.clone();
  gsSideR.position.x = 0.68;
  gShelfGroup.add(gsBack, gsSideL, gsSideR);

  [0.18, 0.72, 1.28].forEach((sy) => {
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.05, 0.46)), plankMat);
    plank.position.set(0, sy, 0);
    plank.castShadow = true;
    gShelfGroup.add(plank);
  });

  // Mini Carved Wooden Bananas on Shelf
  const carvedWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3b256, roughness: 0.6 }));
  [-0.36, 0.05, 0.38].forEach((bx, idx) => {
    const cb = createBananaMesh(carvedWoodMat, bananaTipMat, 0.65);
    cb.position.set(bx, 0.82, 0.04);
    cb.rotation.y = idx * 0.4;
    gShelfGroup.add(cb);
  });

  // Cute Little Carved Koalas on Top Shelf!
  const koalaGrayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.78 }));
  const koalaNoseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4 }));
  [-0.3, 0.28].forEach((kx) => {
    const miniK = new THREE.Group();
    miniK.position.set(kx, 1.38, 0.02);
    const kBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), koalaGrayMat);
    const kHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 10, 8)), koalaGrayMat);
    kHead.position.y = 0.12;
    const kEarL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 8, 6)), koalaGrayMat);
    kEarL.position.set(-0.07, 0.16, 0);
    const kEarR = kEarL.clone();
    kEarR.position.x = 0.07;
    const kNose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 6)), koalaNoseMat);
    kNose.position.set(0, 0.115, 0.07);
    miniK.add(kBody, kHead, kEarL, kEarR, kNose);
    gShelfGroup.add(miniK);
  });

  tagInteractive(gShelfGroup, 'garden_shelf');
  addHitbox('garden_shelf', [1.55, 1.55, 0.65], [-16.1, 0.78, 11.15]);

  // =========================================================================
  // 4. COLORFUL FLOWER MEADOW FOR PICKING FLOWERS
  // =========================================================================
  const meadowGroup = new THREE.Group();
  meadowGroup.position.set(-13.2, 0, 12.6);
  scene.add(meadowGroup);

  const bedFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.14, 1.6)), plankMat);
  bedFrame.position.y = 0.07;
  const bedSoil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.02, 0.15, 1.42)), soilMat);
  bedSoil.position.y = 0.075;
  meadowGroup.add(bedFrame, bedSoil);

  const flPalette = [0xf472b6, 0xfacc15, 0xc084fc, 0xfb7185, 0xfb923c, 0x38bdf8];
  for (let i = 0; i < 18; i++) {
    const fx = -0.82 + (i % 6) * 0.33 + ((i % 2) * 0.05);
    const fz = -0.5 + Math.floor(i / 6) * 0.48;
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.018, 0.24, 6)), leafBrightMat);
    stem.position.set(fx, 0.24, fz);
    const bloom = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.068, 8, 6)),
      trackMat(new THREE.MeshStandardMaterial({ color: flPalette[i % flPalette.length], roughness: 0.45 })),
    );
    bloom.scale.set(1.15, 0.6, 1.15);
    bloom.position.set(fx, 0.37, fz);
    meadowGroup.add(stem, bloom);
  }
  tagInteractive(meadowGroup, 'garden_flowers');
  addHitbox('garden_flowers', [2.3, 0.75, 1.7], [-13.2, 0.38, 12.6]);

  // =========================================================================
  // 5. BANANA PLANT & WATERING CAN
  // =========================================================================
  const bPlantGroup = new THREE.Group();
  bPlantGroup.position.set(-10.4, 0, 12.8);
  scene.add(bPlantGroup);

  const bpSoil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.82, 0.14, 16)), soilMat);
  bpSoil.position.y = 0.07;
  const bpStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 0.88, 10)), leafDarkMat);
  bpStem.position.y = 0.48;
  bpStem.castShadow = true;
  bPlantGroup.add(bpSoil, bpStem);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 10, 8)), leafBrightMat);
    frond.scale.set(1.35, 0.12, 0.55);
    frond.position.set(Math.cos(a) * 0.44, 0.92 + (i % 2) * 0.12, Math.sin(a) * 0.44);
    frond.rotation.y = -a;
    frond.rotation.z = -0.32;
    frond.castShadow = true;
    bPlantGroup.add(frond);
  }

  // Banana bunches (scale up smoothly when watered!)
  const bananaBunches: THREE.Group[] = [];
  [0.5, 2.6, 4.7].forEach((a) => {
    const bunch = createBananaMesh(bananaYellowMat, bananaTipMat, 0.55);
    bunch.position.set(Math.cos(a) * 0.22, 0.78, Math.sin(a) * 0.22);
    bunch.rotation.y = -a;
    bPlantGroup.add(bunch);
    bananaBunches.push(bunch);
  });

  tagInteractive(bPlantGroup, 'banana_plant');
  addHitbox('banana_plant', [1.6, 1.5, 1.6], [-10.4, 0.75, 12.8]);

  // Watering Can beside Banana Plant
  const wateringCanHome = new THREE.Vector3(-9.75, 0, 13.55);
  const wateringCan = new THREE.Group();
  wateringCan.position.copy(wateringCanHome);
  scene.add(wateringCan);
  const canMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 }));
  const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.26, 14)), canMat);
  canBody.position.y = 0.13;
  canBody.castShadow = true;
  const canSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.04, 0.26, 8)), canMat);
  canSpout.position.set(-0.18, 0.2, 0);
  canSpout.rotation.z = 0.75;
  const canHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.1, 0.02, 8, 14)), canMat);
  canHandle.position.set(0.14, 0.18, 0);
  wateringCan.add(canBody, canSpout, canHandle);
  tagInteractive(wateringCan, 'banana_plant');

  const waterDroplets = new THREE.Group();
  waterDroplets.position.set(-10.25, 0.75, 12.95);
  waterDroplets.visible = false;
  const dropMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  for (let i = 0; i < 10; i++) {
    const drop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.03, 6, 6)), dropMat);
    drop.position.set((Math.random() - 0.5) * 0.35, -Math.random() * 0.45, (Math.random() - 0.5) * 0.35);
    waterDroplets.add(drop);
  }
  scene.add(waterDroplets);

  // =========================================================================
  // 6. BANANA-LEAF WOVEN HAMMOCK BETWEEN TWO TREES
  // =========================================================================
  [-16.5, -12.9].forEach((tx) => {
    const hTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 2.9, 10)), barkLightMat);
    hTrunk.position.set(tx, 1.45, 19.6);
    hTrunk.castShadow = true;
    const hCrown = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.85, 12, 10)), leafBrightMat);
    hCrown.scale.set(1.2, 0.65, 1.2);
    hCrown.position.set(tx, 3.05, 19.6);
    hCrown.castShadow = true;
    scene.add(hTrunk, hCrown);
  });

  const hammockPivot = new THREE.Group();
  hammockPivot.position.set(-14.7, 1.38, 19.6);
  scene.add(hammockPivot);

  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8a862, roughness: 0.85 }));
  const leafHammockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57b854, roughness: 0.68 }));
  [-1, 1].forEach((side) => {
    const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8)), ropeMat);
    cord.rotation.z = side * -1.05;
    cord.position.set(side * 1.35, -0.22, 0);
    hammockPivot.add(cord);
  });
  const hammockBed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 2.0, 14, 1, false, 0, Math.PI)), leafHammockMat);
  hammockBed.rotation.z = Math.PI / 2;
  hammockBed.rotation.x = Math.PI / 2;
  hammockBed.position.y = -0.42;
  hammockBed.scale.set(1.0, 1.0, 0.45);
  hammockBed.castShadow = true;
  hammockPivot.add(hammockBed);
  tagInteractive(hammockPivot, 'garden_hammock');
  addHitbox('garden_hammock', [2.8, 1.2, 1.2], [-14.7, 0.9, 19.6]);

  // =========================================================================
  // 7. FLOWERING BUTTERFLY BUSH + 5 ANIMATED BUTTERFLIES + NOSE BUTTERFLY
  // =========================================================================
  const bushGroup = new THREE.Group();
  bushGroup.position.set(-9.5, 0, 17.6);
  scene.add(bushGroup);

  [
    [0, 0.55, 0, 0.68],
    [-0.4, 0.45, 0.25, 0.48],
    [0.42, 0.48, -0.22, 0.5],
  ].forEach(([bx, by, bz, r]) => {
    const b = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 12, 10)), leafDarkMat);
    b.position.set(bx, by, bz);
    b.castShadow = true;
    bushGroup.add(b);
  });
  for (let i = 0; i < 14; i++) {
    const theta = i * 2.1;
    const fl = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.075, 8, 6)),
      trackMat(new THREE.MeshStandardMaterial({ color: flPalette[i % flPalette.length], roughness: 0.45 })),
    );
    fl.position.set(Math.cos(theta) * 0.58, 0.55 + (i % 4) * 0.14, Math.sin(theta) * 0.58);
    bushGroup.add(fl);
  }
  tagInteractive(bushGroup, 'butterfly_bush');
  addHitbox('butterfly_bush', [1.7, 1.35, 1.7], [-9.5, 0.68, 17.6]);

  const makeButterfly = (colorHex: number) => {
    const group = new THREE.Group();
    const wingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.22,
        side: THREE.DoubleSide,
        roughness: 0.4,
      }),
    );
    const wingGeo = trackGeo(new THREE.CircleGeometry(0.075, 8));
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.x = -0.045;
    leftWing.rotation.x = -Math.PI / 2;
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.x = 0.045;
    rightWing.rotation.x = -Math.PI / 2;
    const bBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.012, 0.05, 4, 6)), barkDarkMat);
    bBody.rotation.x = Math.PI / 2;
    group.add(leftWing, rightWing, bBody);
    return { group, leftWing, rightWing };
  };

  const bfColors = [0xf472b6, 0xfacc15, 0x38bdf8, 0xfb923c, 0xc084fc];
  const butterflies: ButterflyHandle[] = bfColors.map((col, idx) => {
    const bf = makeButterfly(col);
    scene.add(bf.group);
    return {
      ...bf,
      center: new THREE.Vector3(-9.5, 1.15 + (idx % 3) * 0.22, 17.6),
      phase: idx * 1.3,
      speed: 1.6 + idx * 0.22,
      radius: 0.65 + (idx % 3) * 0.25,
    };
  });

  const noseButterfly = makeButterfly(0xf472b6);
  noseButterfly.group.visible = false;
  scene.add(noseButterfly.group);

  // =========================================================================
  // 8. 4 DIFFERENT CLIMBABLE GARDEN TREES WITH VARYING HEIGHTS
  // =========================================================================
  const buildClimbTree = (
    id: InteractiveId,
    x: number,
    z: number,
    trunkH: number,
    trunkR: number,
    bark: THREE.Material,
    foliage: THREE.Material,
    style: 'cherry' | 'palm' | 'birch' | 'oak',
  ) => {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    scene.add(tg);

    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(trunkR * 0.72, trunkR, trunkH, 10)), bark);
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    tg.add(trunk);

    if (style === 'palm') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.68, 10, 8)), foliage);
        frond.scale.set(1.5, 0.14, 0.48);
        frond.position.set(Math.cos(a) * 0.65, trunkH, Math.sin(a) * 0.65);
        frond.rotation.y = -a;
        frond.rotation.z = -0.28;
        frond.castShadow = true;
        tg.add(frond);
      }
    } else {
      const cR = style === 'cherry' ? 0.85 : style === 'birch' ? 1.05 : 1.35;
      const c1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(cR, 12, 10)), foliage);
      c1.position.y = trunkH + cR * 0.45;
      c1.castShadow = true;
      const c2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(cR * 0.72, 10, 8)), foliage);
      c2.position.set(cR * 0.42, trunkH + cR * 0.18, 0.25);
      c2.castShadow = true;
      tg.add(c1, c2);
    }

    tagInteractive(tg, id);
    addHitbox(id, [1.25, trunkH + 1.2, 1.25], [x, (trunkH + 1.2) / 2, z]);
  };

  buildClimbTree('garden_tree_small', -8.0, 11.4, 1.55, 0.16, barkDarkMat, blossomPinkMat, 'cherry');
  buildClimbTree('garden_tree_medium', -7.8, 14.8, 2.35, 0.18, barkLightMat, leafBrightMat, 'palm');
  buildClimbTree('garden_tree_tall', -18.6, 21.4, 3.15, 0.19, birchBarkMat, leafBrightMat, 'birch');
  buildClimbTree('garden_tree_high', -9.8, 21.2, 3.85, 0.26, barkDarkMat, leafDarkMat, 'oak');

  // =========================================================================
  // 9. EVENING GARDEN FAIRY LIGHTS & NIGHTTIME FIREFLIES
  // =========================================================================
  const gardenLampLights: THREE.PointLight[] = [];
  const gardenBulbMats: THREE.MeshStandardMaterial[] = [];

  const stringPosts: [number, number][] = [
    [-19.2, 12.2],
    [-14.6, 10.6],
    [-11.2, 15.6],
    [-16.5, 19.6],
    [-12.9, 19.6],
  ];
  stringPosts.forEach(([px, pz], idx) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 2.35, 8)), barkDarkMat);
    pole.position.set(px, 1.18, pz);
    scene.add(pole);

    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe8a3,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.1,
        roughness: 0.3,
      }),
    );
    const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), bulbMat);
    lantern.position.set(px, 2.38, pz);
    scene.add(lantern);
    gardenBulbMats.push(bulbMat);

    if (idx % 2 === 0) {
      const pl = new THREE.PointLight(0xffd27d, 0, 10, 1.5);
      pl.position.set(px, 2.3, pz);
      scene.add(pl);
      gardenLampLights.push(pl);
    }
  });

  // Extra string-light strand draped along hammock trees & treehouse railing
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const lx = THREE.MathUtils.lerp(-16.5, -12.9, t);
    const ly = 2.45 - Math.sin(t * Math.PI) * 0.32;
    const bMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.1,
      }),
    );
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 6)), bMat);
    bulb.position.set(lx, ly, 19.6);
    scene.add(bulb);
    gardenBulbMats.push(bMat);
  }

  // Magical Glowing Nighttime Fireflies roaming gracefully all across the outdoor garden
  const fireflyGlowTex = trackTex(createFireflyGlowTexture());
  const fireflyCoreGeo = trackGeo(new THREE.SphereGeometry(0.038, 8, 6));
  const fireflyTints = [0xeaff8f, 0xfef08a, 0xd9f99d, 0xfde047];
  const fireflies: FireflyHandle[] = [];

  for (let i = 0; i < 44; i++) {
    const isHighTreehouse = i >= 36;
    const base = isHighTreehouse
      ? new THREE.Vector3(
          -20.5 + (Math.random() - 0.5) * 6.5,
          2.6 + Math.random() * 2.1,
          17.5 + (Math.random() - 0.5) * 6.0,
        )
      : new THREE.Vector3(
          -22.4 + Math.random() * 15.2,
          0.65 + Math.random() * 2.15,
          10.8 + Math.random() * 11.4,
        );

    const group = new THREE.Group();
    group.position.copy(base);
    group.visible = false;

    const tint = fireflyTints[i % fireflyTints.length];
    const coreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfffce0,
        transparent: true,
        opacity: 0,
        fog: false,
      }),
    );
    const core = new THREE.Mesh(fireflyCoreGeo, coreMat);
    group.add(core);

    const haloMat = trackMat(
      new THREE.SpriteMaterial({
        map: fireflyGlowTex,
        color: tint,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(0.46, 0.46, 1);
    group.add(halo);

    scene.add(group);
    fireflies.push({
      group,
      halo,
      haloMat,
      coreMat,
      base,
      phase: Math.random() * Math.PI * 2,
      speedX: 0.32 + Math.random() * 0.42,
      speedY: 0.65 + Math.random() * 0.65,
      speedZ: 0.28 + Math.random() * 0.42,
      ampX: 1.45 + Math.random() * 2.15,
      ampY: 0.35 + Math.random() * 0.55,
      ampZ: 1.45 + Math.random() * 2.15,
      twinkleSpeed: 1.9 + Math.random() * 2.4,
    });
  }

  // Two subtle warm drifting lights so the nighttime meadow gently catches the fireflies' glow
  const fireflySwarmLights: THREE.PointLight[] = [];
  [
    [-14.2, 1.4, 15.0],
    [-11.5, 1.6, 19.0],
  ].forEach(([lx, ly, lz]) => {
    const fl = new THREE.PointLight(0xd9f99d, 0, 7.5, 1.7);
    fl.position.set(lx, ly, lz);
    scene.add(fl);
    fireflySwarmLights.push(fl);
  });

  return {
    gardenLampLights,
    gardenBulbMats,
    fireflies,
    fireflySwarmLights,
    wateringCan,
    wateringCanHome,
    waterDroplets,
    bananaBunches,
    hammockPivot,
    butterflies,
    noseButterfly,
    treehouseCanopy,
  };
}
