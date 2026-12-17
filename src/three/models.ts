import * as THREE from 'three';
import {
  createBlanketTexture,
  createKoalaPosterTexture,
  createLaptopScreenTexture,
  createRugTexture,
  createTreePosterTexture,
  createWallpaperTexture,
  createWindowSkyTexture,
  createWoodFloorTexture,
} from './textures';
import { InteractiveId } from '../types/game';

export interface MonitaRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tailSegments: THREE.Group[];
  flowerCrown: THREE.Group;
  eyelids: THREE.Mesh[];
  mouthHappy: THREE.Mesh;
  mouthOpen: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  monitaHitbox: THREE.Mesh;
}

export interface PillowPose {
  pos: THREE.Vector3;
  rot: THREE.Euler;
  scale: THREE.Vector3;
}

export interface RoomHandles {
  monita: MonitaRig;
  hitboxes: THREE.Mesh[];
  laptopLid: THREE.Group;
  laptopScreenMat: THREE.MeshStandardMaterial;
  skyMat: THREE.MeshStandardMaterial;
  sunMesh: THREE.Mesh;
  pillows: {
    mesh: THREE.Group;
    normal: PillowPose;
    cave: PillowPose;
  }[];
  caveFairyLights: THREE.Group;
  caveGlowLight: THREE.PointLight;
  sleepBlanketBump: THREE.Mesh;
  dreamGroup: THREE.Group;
  dreamBananas: THREE.Group[];
  dreamKoala: THREE.Group;
  roomLights: {
    key: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
    lamp: THREE.PointLight;
    fairy: THREE.PointLight;
  };
  bedroomSwitchKnob: THREE.Mesh;
  flowerPropOnTable: THREE.Group;
  koalaPlush: THREE.Group;
  fireworkGroup: THREE.Group;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

function tagInteractive(obj: THREE.Object3D, id: InteractiveId) {
  obj.userData.interactiveId = id;
  obj.traverse((child) => {
    child.userData.interactiveId = id;
  });
}

export function createBananaMesh(
  matYellow: THREE.Material,
  matTip: THREE.Material,
  scale = 1,
): THREE.Group {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.05, 0),
    new THREE.Vector3(-0.05, -0.02, 0),
    new THREE.Vector3(0.06, -0.02, 0),
    new THREE.Vector3(0.15, 0.06, 0),
  ]);
  const bodyGeo = new THREE.TubeGeometry(curve, 16, 0.036, 10, false);
  const body = new THREE.Mesh(bodyGeo, matYellow);
  body.castShadow = true;
  group.add(body);

  const tipGeo = new THREE.ConeGeometry(0.022, 0.04, 8);
  const tipL = new THREE.Mesh(tipGeo, matTip);
  tipL.position.set(-0.15, 0.065, 0);
  tipL.rotation.z = 0.65;
  group.add(tipL);

  const tipR = new THREE.Mesh(tipGeo, matTip);
  tipR.position.set(0.16, 0.078, 0);
  tipR.rotation.z = -0.65;
  group.add(tipR);

  group.scale.setScalar(scale);
  return group;
}

export function createMonita(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): MonitaRig {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const furMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x734429, roughness: 0.86, metalness: 0.02 }),
  );
  const furDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x522e1b, roughness: 0.88 }),
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4c7a4, roughness: 0.64 }),
  );
  const cheekMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf392a8, roughness: 0.7 }),
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d110b, roughness: 0.12, metalness: 0.1 }),
  );
  const whiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }),
  );
  const dressMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeb5286, roughness: 0.62 }),
  );
  const dressTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.52 }),
  );
  const ribbonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.42 }),
  );

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Legs (pivot at hip y = 0.34)
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.34, 0);

    const thigh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.052, 0.16, 8, 12)), furMat);
    thigh.position.y = -0.14;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const foot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.058, 12, 10)), skinMat);
    foot.scale.set(0.95, 0.55, 1.45);
    foot.position.set(0, -0.305, 0.032);
    foot.castShadow = true;
    legPivot.add(foot);

    return legPivot;
  };
  const leftLeg = makeLeg(-0.085);
  const rightLeg = makeLeg(0.085);
  bodyGroup.add(leftLeg, rightLeg);

  // Dress skirt (flared LatheGeometry so it drapes gracefully like a girl's dress)
  const skirtPoints = [
    new THREE.Vector2(0.11, 0.34),
    new THREE.Vector2(0.14, 0.24),
    new THREE.Vector2(0.24, 0.09),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, -0.01),
    new THREE.Vector2(0.13, 0.22),
  ];
  const skirtGeo = trackGeo(new THREE.LatheGeometry(skirtPoints, 28));
  const skirt = new THREE.Mesh(skirtGeo, dressMat);
  skirt.position.y = 0.27;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  bodyGroup.add(skirt);

  // Cream lace hem ring
  const hemGeo = trackGeo(new THREE.TorusGeometry(0.274, 0.018, 10, 32));
  const hem = new THREE.Mesh(hemGeo, dressTrimMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.275;
  bodyGroup.add(hem);

  // Bodice
  const bodiceGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.122, 0.22, 18));
  const bodice = new THREE.Mesh(bodiceGeo, dressMat);
  bodice.position.y = 0.67;
  bodice.castShadow = true;
  bodyGroup.add(bodice);

  // Peter Pan collar
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.105, 0.022, 10, 22));
  const collar = new THREE.Mesh(collarGeo, dressTrimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.77;
  bodyGroup.add(collar);

  // Waist sash & cute back bow
  const sashGeo = trackGeo(new THREE.TorusGeometry(0.122, 0.02, 10, 24));
  const sash = new THREE.Mesh(sashGeo, ribbonMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.58;
  bodyGroup.add(sash);

  const bowL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 10, 8)), ribbonMat);
  bowL.scale.set(1.3, 0.85, 0.45);
  bowL.position.set(-0.04, 0.58, -0.14);
  bowL.rotation.z = 0.25;
  const bowR = bowL.clone();
  bowR.position.x = 0.04;
  bowR.rotation.z = -0.25;
  bodyGroup.add(bowL, bowR);

  // Arms (with puff sleeves + monkey hands)
  const makeArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.145, 0.74, 0);

    const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.064, 12, 10)), dressMat);
    puff.position.set(side * 0.01, -0.02, 0);
    puff.castShadow = true;
    armPivot.add(puff);

    const sleeveTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.045, 0.01, 8, 16)), dressTrimMat);
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.set(side * 0.015, -0.07, 0);
    armPivot.add(sleeveTrim);

    const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.036, 0.18, 8, 10)), furMat);
    arm.position.set(side * 0.02, -0.16, 0.01);
    arm.castShadow = true;
    armPivot.add(arm);

    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.046, 12, 10)), skinMat);
    hand.scale.set(0.95, 1.15, 0.78);
    hand.position.set(side * 0.024, -0.29, 0.02);
    hand.castShadow = true;
    armPivot.add(hand);

    return armPivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyGroup.add(leftArm, rightArm);

  // Articulated Monkey Tail (4 chained segments for realistic graceful curl)
  const tailSegments: THREE.Group[] = [];
  let parentTail: THREE.Object3D = bodyGroup;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Group();
    if (i === 0) {
      seg.position.set(0, 0.48, -0.15);
      seg.rotation.x = -0.35;
    } else {
      seg.position.set(0, 0.13, 0);
      seg.rotation.x = 0.25 + i * 0.15;
    }
    const radius = 0.026 - i * 0.002;
    const cyl = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(radius, 0.11, 6, 10)),
      i === 3 ? furDarkMat : furMat,
    );
    cyl.position.y = 0.065;
    cyl.castShadow = true;
    seg.add(cyl);
    parentTail.add(seg);
    tailSegments.push(seg);
    parentTail = seg;
  }

  // Head Group (cute realistic monkey girl head!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.89, 0.01);
  bodyGroup.add(headGroup);

  // Cranium
  const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.168, 22, 18)), furMat);
  cranium.scale.set(1.03, 0.98, 1.0);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Soft hair tuft & pink hair bow
  const hairTuft1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 8)), furDarkMat);
  hairTuft1.scale.set(1.1, 0.85, 0.9);
  hairTuft1.position.set(0, 0.165, 0.02);
  headGroup.add(hairTuft1);

  const headBowL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 8)), ribbonMat);
  headBowL.scale.set(1.2, 0.8, 0.5);
  headBowL.position.set(0.075, 0.155, 0.04);
  headBowL.rotation.z = -0.35;
  const headBowR = headBowL.clone();
  headBowR.position.set(0.125, 0.135, 0.04);
  headBowR.rotation.z = -0.8;
  headGroup.add(headBowL, headBowR);

  // Face mask (upper eye mask + cute projecting muzzle)
  const maskL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.074, 14, 12)), skinMat);
  maskL.scale.set(1.05, 1.0, 0.55);
  maskL.position.set(-0.048, 0.025, 0.13);
  const maskR = maskL.clone();
  maskR.position.x = 0.048;
  headGroup.add(maskL, maskR);

  const muzzle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.098, 16, 14)), skinMat);
  muzzle.scale.set(1.12, 0.82, 0.78);
  muzzle.position.set(0, -0.05, 0.135);
  headGroup.add(muzzle);

  // Rosy cheeks
  const cheekL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 10, 8)), cheekMat);
  cheekL.scale.set(1.1, 0.75, 0.4);
  cheekL.position.set(-0.088, -0.025, 0.145);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.088;
  headGroup.add(cheekL, cheekR);

  // Expressive Monkey Ears
  const makeEar = (side: -1 | 1) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.175, 0.015, -0.005);
    earGroup.rotation.y = side * -0.2;

    const outer = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.066, 14, 12)), furMat);
    outer.scale.set(0.95, 1.05, 0.42);
    outer.castShadow = true;
    earGroup.add(outer);

    const inner = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 12, 10)), skinMat);
    inner.scale.set(0.9, 1.0, 0.3);
    inner.position.z = 0.016;
    earGroup.add(inner);

    return earGroup;
  };
  headGroup.add(makeEar(-1), makeEar(1));

  // Glossy eyes + catchlights + eyelids for blinking
  const eyelids: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 12, 10)), eyeMat);
    eye.position.set(side * 0.052, 0.025, 0.165);
    headGroup.add(eye);

    const catchlight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0085, 8, 8)), whiteMat);
    catchlight.position.set(side * 0.058, 0.034, 0.186);
    headGroup.add(catchlight);

    const eyelid = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.028, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      furMat,
    );
    eyelid.position.set(side * 0.052, 0.025, 0.165);
    eyelid.scale.set(1, 0.05, 1);
    headGroup.add(eyelid);
    eyelids.push(eyelid);
  });

  // Expressive Eyebrows
  const browGeo = trackGeo(new THREE.CapsuleGeometry(0.006, 0.028, 4, 6));
  const leftBrow = new THREE.Mesh(browGeo, furDarkMat);
  leftBrow.rotation.z = Math.PI / 2 - 0.12;
  leftBrow.position.set(-0.052, 0.068, 0.17);
  const rightBrow = new THREE.Mesh(browGeo, furDarkMat);
  rightBrow.rotation.z = Math.PI / 2 + 0.12;
  rightBrow.position.set(0.052, 0.068, 0.17);
  headGroup.add(leftBrow, rightBrow);

  // Cute tiny monkey nostrils, happy smile, and open-mouth (yawn / surprise / eat)
  [-1, 1].forEach((side) => {
    const nostril = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.008, 8, 6)), furDarkMat);
    nostril.position.set(side * 0.016, -0.024, 0.21);
    headGroup.add(nostril);
  });

  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.034, -0.058, 0.195),
    new THREE.Vector3(0, -0.072, 0.205),
    new THREE.Vector3(0.034, -0.058, 0.195),
  ]);
  const smileGeo = trackGeo(new THREE.TubeGeometry(smileCurve, 10, 0.005, 6, false));
  const mouthHappy = new THREE.Mesh(smileGeo, furDarkMat);
  headGroup.add(mouthHappy);

  const mouthOpen = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.026, 10, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 })),
  );
  mouthOpen.scale.set(1.0, 1.15, 0.5);
  mouthOpen.position.set(0, -0.068, 0.195);
  mouthOpen.visible = false;
  headGroup.add(mouthOpen);

  // Flower Crown (hidden until player puts flowers on her head!)
  const flowerCrown = new THREE.Group();
  flowerCrown.position.set(0, 0.145, 0.015);
  flowerCrown.visible = false;
  const vineRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.125, 0.012, 8, 24)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4d9b58, roughness: 0.7 })),
  );
  vineRing.rotation.x = Math.PI / 2 - 0.15;
  flowerCrown.add(vineRing);

  const flowerColors = [0xf472b6, 0xfacc15, 0xfb7185, 0xc084fc, 0xfde047];
  for (let i = 0; i < 5; i++) {
    const angle = -0.9 + i * 0.45;
    const flGroup = new THREE.Group();
    flGroup.position.set(Math.sin(angle) * 0.125, 0.015, Math.cos(angle) * 0.125);
    const petalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: flowerColors[i], roughness: 0.5 }),
    );
    const center = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.014, 8, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 })),
    );
    flGroup.add(center);
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.013, 8, 6)), petalMat);
      petal.scale.set(1, 0.5, 1);
      petal.position.set(Math.cos(pa) * 0.02, 0.002, Math.sin(pa) * 0.02);
      flGroup.add(petal);
    }
    flowerCrown.add(flGroup);
  }
  headGroup.add(flowerCrown);

  // Contact shadow disc grounded at y = 0.005
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.28, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x2b1722,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      }),
    ),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.006;
  root.add(contactShadow);

  // Direct click hitbox on Monita
  const monitaHitbox = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 1.08, 10)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false })),
  );
  monitaHitbox.position.y = 0.54;
  monitaHitbox.layers.set(1);
  monitaHitbox.userData.interactiveId = 'monita';
  root.add(monitaHitbox);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tailSegments,
    flowerCrown,
    eyelids,
    mouthHappy,
    mouthOpen,
    leftBrow,
    rightBrow,
    monitaHitbox,
  };
}

export function buildMonitasRoom(
  scene: THREE.Scene,
  maxAnisotropy: number,
): RoomHandles {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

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

  // Lighting Rig (warm cozy bedroom key + cool hemisphere + desk lamp + fairy light)
  const hemiLight = new THREE.HemisphereLight(0xdce8ff, 0xf2c9b6, 0.9);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
  keyLight.position.set(3.5, 6.2, 4.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -5.5;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const deskLampLight = new THREE.PointLight(0xffdca8, 0.9, 6, 1.6);
  deskLampLight.position.set(3.1, 1.45, -2.0);
  scene.add(deskLampLight);

  const fairyAmbLight = new THREE.PointLight(0xffcf96, 0.5, 7, 1.5);
  fairyAmbLight.position.set(-2.2, 2.3, -2.2);
  scene.add(fairyAmbLight);

  // Textures
  const woodTex = trackTex(createWoodFloorTexture(maxAnisotropy));
  const wallTex = trackTex(createWallpaperTexture(maxAnisotropy));
  const rugTex = trackTex(createRugTexture(maxAnisotropy));
  const blanketTex = trackTex(createBlanketTexture(maxAnisotropy));
  const koalaPosterTex = trackTex(createKoalaPosterTexture(maxAnisotropy));
  const treePosterTex = trackTex(createTreePosterTexture(maxAnisotropy));
  const skyTex = trackTex(createWindowSkyTexture(maxAnisotropy));
  const laptopScreenTex = trackTex(createLaptopScreenTexture(maxAnisotropy));

  // Room Structure (Floor + 3 Walls + Baseboards)
  const floorMat = trackMat(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 }));
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 7.2)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const wallMat = trackMat(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 }));
  const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb67a4e, roughness: 0.52 }));

  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 3.8, 0.16)), wallMat);
  backWall.position.set(0, 1.9, -3.58);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Left wall with wide doorway opening at z in [-1.0, 0.8] (height 2.35) leading into the Hallway!
  const leftWallBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 2.6)), wallMat);
  leftWallBack.position.set(-4.08, 1.9, -2.3);
  leftWallBack.receiveShadow = true;
  const leftWallFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 2.8)), wallMat);
  leftWallFront.position.set(-4.08, 1.9, 2.2);
  leftWallFront.receiveShadow = true;
  const leftDoorLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.45, 1.8)), wallMat);
  leftDoorLintel.position.set(-4.08, 3.075, -0.1);
  scene.add(leftWallBack, leftWallFront, leftDoorLintel);

  // Doorframe trim around bedroom doorway
  const doorFrameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.1, 1.92)), trimMat);
  doorFrameTop.position.set(-4.08, 2.38, -0.1);
  const doorFramePostN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 2.4, 0.09)), trimMat);
  doorFramePostN.position.set(-4.08, 1.2, -1.02);
  const doorFramePostS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 2.4, 0.09)), trimMat);
  doorFramePostS.position.set(-4.08, 1.2, 0.82);
  scene.add(doorFrameTop, doorFramePostN, doorFramePostS);

  const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 7.2)), wallMat);
  rightWall.position.set(4.08, 1.9, 0);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // Baseboards (split around doorway on left wall)
  const backBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.1, 0.16, 0.04)), trimMat);
  backBase.position.set(0, 0.08, -3.48);
  const leftBaseN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.16, 2.5)), trimMat);
  leftBaseN.position.set(-3.98, 0.08, -2.25);
  const leftBaseS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.16, 2.75)), trimMat);
  leftBaseS.position.set(-3.98, 0.08, 2.2);
  const rightBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.16, 7.1)), trimMat);
  rightBase.position.set(3.98, 0.08, 0);
  scene.add(backBase, leftBaseN, leftBaseS, rightBase);

  // Cozy round woven rug (offset +0.02 on Y to prevent Z-fighting)
  const rug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.72, 1.74, 0.02, 42)),
    trackMat(new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 })),
  );
  rug.position.set(0.1, 0.015, 0.35);
  rug.receiveShadow = true;
  scene.add(rug);

  const hitboxes: THREE.Mesh[] = [];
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

  // ==================== WINDOW & ROUND BANANA SUN ====================
  const windowGroup = new THREE.Group();
  windowGroup.position.set(0.4, 2.02, -3.46);
  scene.add(windowGroup);

  const skyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: skyTex,
      emissive: 0xfff5d6,
      emissiveIntensity: 0.38,
      roughness: 0.9,
    }),
  );
  const skyBackdrop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.48, 1.38)),
    skyMat,
  );
  skyBackdrop.position.z = 0.01;
  windowGroup.add(skyBackdrop);

  // The Round Banana in the Sky (Sun)
  const sunMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.19, 20, 16)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 0.95,
        roughness: 0.3,
      }),
    ),
  );
  sunMesh.scale.set(1, 1, 0.35);
  sunMesh.position.set(0.28, 0.26, 0.04);
  windowGroup.add(sunMesh);

  // Window frame + sill + mullions
  const frameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd49a6a, roughness: 0.48 }));
  const topF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.09, 0.1)), frameMat);
  topF.position.set(0, 0.72, 0.04);
  const botF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.1, 0.16)), frameMat);
  botF.position.set(0, -0.72, 0.06);
  const leftF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 1.48, 0.1)), frameMat);
  leftF.position.set(-0.78, 0, 0.04);
  const rightF = leftF.clone();
  rightF.position.x = 0.78;
  const mullionV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.4, 0.06)), frameMat);
  mullionV.position.z = 0.04;
  const mullionH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.04, 0.06)), frameMat);
  mullionH.position.z = 0.04;
  windowGroup.add(topF, botF, leftF, rightF, mullionV, mullionH);

  // Vivid berry curtains
  const curtainMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe05d88, roughness: 0.75 }));
  [-1, 1].forEach((side) => {
    const curtain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 1.56, 12)), curtainMat);
    curtain.scale.set(1, 1, 0.5);
    curtain.position.set(side * 0.88, -0.02, 0.08);
    curtain.castShadow = true;
    windowGroup.add(curtain);
  });

  // Glass pane
  const glassPane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.48, 1.38)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
      }),
    ),
  );
  glassPane.position.z = 0.06;
  windowGroup.add(glassPane);
  tagInteractive(windowGroup, 'window');
  addHitbox('window', [1.7, 1.55, 0.35], [0.4, 2.02, -3.38]);

  // ==================== POSTERS ON THE WALL ====================
  const koalaFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8d493a, roughness: 0.5 }));
  const treeFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6b4f, roughness: 0.5 }));

  const makePoster = (
    id: InteractiveId,
    tex: THREE.Texture,
    frameMaterial: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(x, y, z);

    const backing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 1.24, 0.04)), frameMaterial);
    backing.castShadow = true;
    pGroup.add(backing);

    const art = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.86, 1.14)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })),
    );
    art.position.z = 0.022;
    pGroup.add(art);

    tagInteractive(pGroup, id);
    scene.add(pGroup);
    addHitbox(id, [1.02, 1.3, 0.25], [x, y, z + 0.06]);
  };

  makePoster('poster_koala', koalaPosterTex, koalaFrameMat, -1.05, 2.1, -3.47);
  makePoster('poster_tree', treePosterTex, treeFrameMat, 1.85, 2.1, -3.47);

  // ==================== BED, BLANKET & TRANSFORMING PILLOWS ====================
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-2.25, 0, -2.05);
  scene.add(bedGroup);

  const bedWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa66b46, roughness: 0.55 }));
  const pinkAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe25387, roughness: 0.55 }));
  const mattressMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7dcb4, roughness: 0.85 }));
  const blanketMat = trackMat(new THREE.MeshStandardMaterial({ map: blanketTex, roughness: 0.85 }));

  // Frame base & 4 legs
  const bedFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.22, 2.38)), bedWoodMat);
  bedFrame.position.y = 0.26;
  bedFrame.castShadow = true;
  bedFrame.receiveShadow = true;
  bedGroup.add(bedFrame);

  [
    [-0.86, -1.08],
    [0.86, -1.08],
    [-0.86, 1.08],
    [0.86, 1.08],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.045, 0.2, 10)), bedWoodMat);
    leg.position.set(lx, 0.1, lz);
    leg.castShadow = true;
    bedGroup.add(leg);
  });

  // Headboard
  const headboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.98, 0.96, 0.12)), bedWoodMat);
  headboard.position.set(0, 0.68, -1.14);
  headboard.castShadow = true;
  bedGroup.add(headboard);

  const headTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.82, 0.1, 0.14)), pinkAccentMat);
  headTrim.position.set(0, 1.12, -1.14);
  bedGroup.add(headTrim);

  // Mattress
  const mattress = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.2, 2.24)), mattressMat);
  mattress.position.set(0, 0.44, 0.02);
  mattress.receiveShadow = true;
  bedGroup.add(mattress);

  // Blanket over front 65% of bed
  const blanket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.84, 0.07, 1.45)), blanketMat);
  blanket.position.set(0, 0.545, 0.41);
  blanket.receiveShadow = true;
  blanket.castShadow = true;
  bedGroup.add(blanket);

  // Extra snuggle bump when Monita sleeps under the blanket
  const sleepBlanketBump = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.45, 16, 12)),
    blanketMat,
  );
  sleepBlanketBump.scale.set(0.72, 0.45, 1.25);
  sleepBlanketBump.position.set(0.05, 0.58, 0.15);
  sleepBlanketBump.visible = false;
  bedGroup.add(sleepBlanketBump);

  tagInteractive(bedGroup, 'bed');
  addHitbox('bed', [1.95, 0.72, 2.4], [-2.25, 0.36, -2.05]);

  // Cozy Bedside Prayer Mat / Kneeling Spot right in front of Monita's bed
  const prayerSpotGroup = new THREE.Group();
  prayerSpotGroup.position.set(-2.25, 0, -0.42);
  scene.add(prayerSpotGroup);
  const prayerMatBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 0.024, 0.72)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb784a7, roughness: 0.88 })),
  );
  prayerMatBase.position.y = 0.012;
  prayerMatBase.receiveShadow = true;
  const prayerMatInner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.18, 0.028, 0.54)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf4e3cf, roughness: 0.9 })),
  );
  prayerMatInner.position.y = 0.014;
  prayerMatInner.receiveShadow = true;
  const prayerCushion = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.055, 0.34)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe6a4b4, roughness: 0.85 })),
  );
  prayerCushion.position.set(0, 0.04, -0.06);
  prayerCushion.castShadow = true;
  prayerCushion.receiveShadow = true;
  prayerSpotGroup.add(prayerMatBase, prayerMatInner, prayerCushion);
  tagInteractive(prayerSpotGroup, 'prayer_spot');
  addHitbox('prayer_spot', [1.62, 0.28, 0.92], [-2.25, 0.14, -0.42]);

  // 5 Interactive Pillows (vibrant distinct colors, animate between headboard -> glowing cave!)
  const pillowColors = [0xf4729e, 0xfbbf24, 0x6ee7b7, 0xc084fc, 0xfb923c];
  const pillowSpecs: { normal: PillowPose; cave: PillowPose }[] = [
    // Left wall pillow of cave
    {
      normal: {
        pos: new THREE.Vector3(-2.65, 0.62, -2.72),
        rot: new THREE.Euler(0.28, 0.08, 0),
        scale: new THREE.Vector3(1.1, 0.42, 0.8),
      },
      cave: {
        pos: new THREE.Vector3(-2.68, 0.82, -1.65),
        rot: new THREE.Euler(0, 0, -1.25),
        scale: new THREE.Vector3(1.15, 0.44, 1.35),
      },
    },
    // Right wall pillow of cave
    {
      normal: {
        pos: new THREE.Vector3(-1.85, 0.62, -2.72),
        rot: new THREE.Euler(0.28, -0.08, 0),
        scale: new THREE.Vector3(1.1, 0.42, 0.8),
      },
      cave: {
        pos: new THREE.Vector3(-1.72, 0.82, -1.65),
        rot: new THREE.Euler(0, 0, 1.25),
        scale: new THREE.Vector3(1.15, 0.44, 1.35),
      },
    },
    // Back wall pillow of cave
    {
      normal: {
        pos: new THREE.Vector3(-2.25, 0.66, -2.85),
        rot: new THREE.Euler(0.55, 0, 0),
        scale: new THREE.Vector3(1.25, 0.4, 0.75),
      },
      cave: {
        pos: new THREE.Vector3(-2.2, 0.82, -2.22),
        rot: new THREE.Euler(1.32, 0, 0),
        scale: new THREE.Vector3(1.25, 0.42, 1.05),
      },
    },
    // Roof pillow 1
    {
      normal: {
        pos: new THREE.Vector3(-2.62, 0.72, -2.55),
        rot: new THREE.Euler(0.45, 0.25, 0.1),
        scale: new THREE.Vector3(0.85, 0.36, 0.75),
      },
      cave: {
        pos: new THREE.Vector3(-2.2, 1.26, -1.78),
        rot: new THREE.Euler(0.08, 0, 0.05),
        scale: new THREE.Vector3(1.45, 0.36, 1.2),
      },
    },
    // Cozy floor cushion inside cave
    {
      normal: {
        pos: new THREE.Vector3(-1.82, 0.7, -2.5),
        rot: new THREE.Euler(0.4, -0.25, -0.1),
        scale: new THREE.Vector3(0.85, 0.36, 0.75),
      },
      cave: {
        pos: new THREE.Vector3(-2.2, 0.61, -1.62),
        rot: new THREE.Euler(0, 0, 0),
        scale: new THREE.Vector3(1.15, 0.28, 1.15),
      },
    },
  ];

  const pillows = pillowSpecs.map((spec, idx) => {
    const pGroup = new THREE.Group();
    const pMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.36, 16, 12)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: pillowColors[idx],
          roughness: 0.88,
        }),
      ),
    );
    pMesh.castShadow = true;
    pMesh.receiveShadow = true;
    pGroup.add(pMesh);
    pGroup.position.copy(spec.normal.pos);
    pGroup.rotation.copy(spec.normal.rot);
    pGroup.scale.copy(spec.normal.scale);
    tagInteractive(pGroup, 'pillows');
    scene.add(pGroup);
    return { mesh: pGroup, normal: spec.normal, cave: spec.cave };
  });

  // Fairy lights over the pillow cave entrance
  const caveFairyLights = new THREE.Group();
  caveFairyLights.position.set(-2.2, 0.55, -1.16);
  caveFairyLights.visible = false;
  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    }),
  );
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.48, 0.05, 0),
    new THREE.Vector3(-0.36, 0.52, 0),
    new THREE.Vector3(0, 0.65, 0),
    new THREE.Vector3(0.36, 0.52, 0),
    new THREE.Vector3(0.48, 0.05, 0),
  ]);
  const wireMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(wireCurve, 24, 0.008, 6, false)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x78564c, roughness: 0.7 })),
  );
  caveFairyLights.add(wireMesh);

  for (let i = 0; i <= 8; i++) {
    const pt = wireCurve.getPoint(i / 8);
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 8, 8)), bulbMat);
    bulb.position.copy(pt);
    caveFairyLights.add(bulb);
  }
  const caveGlowLight = new THREE.PointLight(0xffd27d, 1.4, 3.2, 1.5);
  caveGlowLight.position.set(0, 0.42, -0.35);
  caveFairyLights.add(caveGlowLight);
  scene.add(caveFairyLights);

  addHitbox('pillows', [1.45, 0.55, 0.85], [-2.25, 0.75, -2.65]);

  // ==================== KOALA PLUSHIE ON THE BED ====================
  const koalaPlush = new THREE.Group();
  koalaPlush.position.set(-2.72, 0.54, -2.32);
  koalaPlush.rotation.y = 0.55;
  scene.add(koalaPlush);

  const koalaGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 }));
  const koalaCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.9 }));
  const koalaNoseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.35 }));

  const kBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 14, 12)), koalaGreyMat);
  kBody.scale.set(0.95, 1.15, 0.88);
  kBody.position.y = 0.14;
  kBody.castShadow = true;
  koalaPlush.add(kBody);

  const kBelly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 12, 10)), koalaCreamMat);
  kBelly.scale.set(0.9, 1.0, 0.5);
  kBelly.position.set(0, 0.13, 0.09);
  koalaPlush.add(kBelly);

  const kHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.135, 16, 14)), koalaGreyMat);
  kHead.position.set(0, 0.34, 0.02);
  kHead.castShadow = true;
  koalaPlush.add(kHead);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 12, 10)), koalaGreyMat);
    ear.scale.set(1, 1, 0.45);
    ear.position.set(side * 0.135, 0.41, 0.01);
    koalaPlush.add(ear);

    const earIn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 10, 8)), koalaCreamMat);
    earIn.scale.set(1, 1, 0.3);
    earIn.position.set(side * 0.135, 0.41, 0.026);
    koalaPlush.add(earIn);

    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.016, 8, 8)), koalaNoseMat);
    eye.position.set(side * 0.048, 0.36, 0.138);
    koalaPlush.add(eye);

    const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.036, 0.08, 6, 8)), koalaGreyMat);
    arm.position.set(side * 0.13, 0.18, 0.07);
    arm.rotation.z = side * -0.5;
    arm.rotation.x = 0.5;
    koalaPlush.add(arm);

    const leg = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 10, 8)), koalaGreyMat);
    leg.scale.set(0.9, 0.7, 1.2);
    leg.position.set(side * 0.09, 0.04, 0.12);
    koalaPlush.add(leg);
  });

  const kNose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.03, 10, 8)), koalaNoseMat);
  kNose.scale.set(0.75, 1.15, 0.65);
  kNose.position.set(0, 0.335, 0.15);
  koalaPlush.add(kNose);

  tagInteractive(koalaPlush, 'koala');
  addHitbox('koala', [0.46, 0.55, 0.46], [-2.72, 0.76, -2.32]);

  // ==================== DESK, LAPTOP, DIARY & CHAIR ====================
  const deskGroup = new THREE.Group();
  deskGroup.position.set(2.42, 0, -2.18);
  scene.add(deskGroup);

  const deskWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd49662, roughness: 0.48 }));
  const deskPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe65c8d, roughness: 0.52 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a036, roughness: 0.35, metalness: 0.55 }));

  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.95, 0.07, 0.95)), deskWoodMat);
  deskTop.position.y = 0.74;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  [
    [-0.86, -0.38],
    [0.86, -0.38],
    [-0.86, 0.38],
    [0.86, 0.38],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.028, 0.72, 10)), deskWoodMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    deskGroup.add(leg);
  });

  // Cute Desk Drawer
  const drawer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.18, 0.8)), deskPinkMat);
  drawer.position.set(0.58, 0.61, 0);
  deskGroup.add(drawer);

  // Cute Desk Lamp
  const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 14)), deskPinkMat);
  lampBase.position.set(0.76, 0.79, -0.26);
  const lampStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 8)), brassMat);
  lampStem.position.set(0.76, 0.96, -0.26);
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.14, 0.16, 16, 1, true)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, side: THREE.DoubleSide, emissive: 0xf59e0b, emissiveIntensity: 0.35 })),
  );
  lampShade.position.set(0.71, 1.12, -0.22);
  lampShade.rotation.z = 0.35;
  deskGroup.add(lampBase, lampStem, lampShade);

  // Cute Desk Chair (placed slightly tucked to the left so Monita stands right in front)
  const chairGroup = new THREE.Group();
  chairGroup.position.set(2.15, 0, -1.25);
  chairGroup.rotation.y = 0.25;
  scene.add(chairGroup);
  const chairSeat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16)), deskPinkMat);
  chairSeat.position.y = 0.44;
  chairSeat.castShadow = true;
  const chairLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.42, 10)), brassMat);
  chairLeg.position.y = 0.22;
  const chairFoot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 14)), brassMat);
  chairFoot.position.y = 0.02;
  const chairBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.34, 0.05)), deskPinkMat);
  chairBack.position.set(0, 0.68, 0.2);
  chairGroup.add(chairSeat, chairLeg, chairFoot, chairBack);

  // Openable 3D Laptop on Desk
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(-0.28, 0.78, -0.05);
  laptopGroup.rotation.y = 0.14;
  deskGroup.add(laptopGroup);

  const laptopMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.32, metalness: 0.25 }),
  );
  const keyboardMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d2329, roughness: 0.7 }));

  const laptopBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.024, 0.34)), laptopMetalMat);
  laptopBase.castShadow = true;
  laptopGroup.add(laptopBase);

  const keysPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.008, 0.2)), keyboardMat);
  keysPlate.position.set(0, 0.015, -0.03);
  laptopGroup.add(keysPlate);

  const laptopLid = new THREE.Group();
  laptopLid.position.set(0, 0.015, -0.165);
  laptopLid.rotation.x = 0.42; // resting slightly ajar until clicked!
  laptopGroup.add(laptopLid);

  const lidShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.32, 0.018)), laptopMetalMat);
  lidShell.position.set(0, 0.16, 0);
  lidShell.castShadow = true;
  laptopLid.add(lidShell);

  const laptopScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: laptopScreenTex,
      emissive: 0xffe4ef,
      emissiveMap: laptopScreenTex,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    }),
  );
  const screenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.43, 0.27)), laptopScreenMat);
  screenMesh.position.set(0, 0.16, 0.011);
  laptopLid.add(screenMesh);

  tagInteractive(laptopGroup, 'laptop');
  addHitbox('laptop', [0.58, 0.44, 0.46], [2.14, 0.94, -2.23]);

  // Monita's Diary on Desk
  const diaryGroup = new THREE.Group();
  diaryGroup.position.set(0.36, 0.78, 0.16);
  diaryGroup.rotation.y = -0.22;
  deskGroup.add(diaryGroup);

  const diaryCoverMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.52 }));
  const diaryPagesMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6dfba, roughness: 0.8 }));
  const diaryGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.6 }));

  const diaryPages = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.042, 0.36)), diaryPagesMat);
  diaryPages.position.y = 0.022;
  diaryGroup.add(diaryPages);

  const diaryTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.295, 0.014, 0.375)), diaryCoverMat);
  diaryTop.position.y = 0.048;
  diaryTop.castShadow = true;
  diaryGroup.add(diaryTop);

  const diaryClasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.02, 0.07)), diaryGoldMat);
  diaryClasp.position.set(0.145, 0.048, 0);
  diaryGroup.add(diaryClasp);

  const diarySticker = createBananaMesh(
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.3 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.7 })),
    0.35,
  );
  diarySticker.position.set(0, 0.06, 0);
  diarySticker.rotation.x = -Math.PI / 2;
  diaryGroup.add(diarySticker);

  tagInteractive(diaryGroup, 'diary');
  addHitbox('diary', [0.42, 0.25, 0.48], [2.78, 0.84, -2.02]);

  // ==================== BANANA DECORATIONS & PLANT ====================
  const bananaYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 }));
  const bananaTipMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.7 }));

  // 1. Banana Garland along Left Wall
  const garlandGroup = new THREE.Group();
  const garlandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.96, 2.55, -2.8),
    new THREE.Vector3(-3.96, 2.32, -1.6),
    new THREE.Vector3(-3.96, 2.45, -0.4),
    new THREE.Vector3(-3.96, 2.28, 0.8),
    new THREE.Vector3(-3.96, 2.52, 1.9),
  ]);
  const garlandCord = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(garlandCurve, 32, 0.01, 6, false)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.7 })),
  );
  garlandGroup.add(garlandCord);

  for (let i = 1; i < 8; i++) {
    const pt = garlandCurve.getPoint(i / 8);
    const b = createBananaMesh(bananaYellowMat, bananaTipMat, 0.85);
    b.position.copy(pt).add(new THREE.Vector3(0.04, -0.06, 0));
    b.rotation.y = Math.PI / 2;
    b.rotation.z = (i % 2 === 0 ? 0.3 : -0.3);
    garlandGroup.add(b);
  }
  tagInteractive(garlandGroup, 'bananas');
  scene.add(garlandGroup);

  // 2. Cute Bookshelf & Banana Plushie / Fruit Bowl (shifted clear of hallway doorway!)
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-3.55, 0, 2.15);
  scene.add(shelfGroup);

  const shelfMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6fb387, roughness: 0.55 }));
  const shelfBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.95, 1.35)), shelfMat);
  shelfBody.position.y = 0.475;
  shelfBody.castShadow = true;
  shelfBody.receiveShadow = true;
  shelfGroup.add(shelfBody);

  // Bowl of Bananas on top of the shelf
  const bowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.12, 0.12, 18)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf4729e, roughness: 0.35 })),
  );
  bowl.position.set(0.05, 1.01, -0.2);
  bowl.castShadow = true;
  shelfGroup.add(bowl);

  for (let i = 0; i < 3; i++) {
    const b = createBananaMesh(bananaYellowMat, bananaTipMat, 0.95);
    b.position.set(0.05 + (i - 1) * 0.05, 1.07 + i * 0.02, -0.2 + (i % 2) * 0.05);
    b.rotation.set(0.25, i * 0.9, 0.15);
    shelfGroup.add(b);
  }

  // Big Cuddly Banana Plushie sitting on shelf
  const bigBanana = createBananaMesh(bananaYellowMat, bananaTipMat, 1.9);
  bigBanana.position.set(0.02, 1.15, 0.34);
  bigBanana.rotation.set(0, 0.4, 0.3);
  shelfGroup.add(bigBanana);

  tagInteractive(shelfGroup, 'bananas');
  addHitbox('bananas', [0.85, 1.35, 1.45], [-3.55, 0.68, 2.15]);

  // Bedroom Manual Light Switch next to Doorway
  const switchGroup = new THREE.Group();
  switchGroup.position.set(-3.97, 1.28, -1.22);
  scene.add(switchGroup);
  const switchPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.18, 0.14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.4 })),
  );
  const bedroomSwitchKnob = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.05, 0.07, 0.05)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 })),
  );
  bedroomSwitchKnob.position.x = 0.025;
  switchGroup.add(switchPlate, bedroomSwitchKnob);
  tagInteractive(switchGroup, 'bedroom_switch');
  addHitbox('bedroom_switch', [0.22, 0.32, 0.28], [-3.92, 1.28, -1.22]);

  // Bedroom Climbing Rope (in front-right corner)
  const climbBedGroup = new THREE.Group();
  climbBedGroup.position.set(3.55, 0, 2.65);
  scene.add(climbBedGroup);
  const ropeBeam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 10)),
    trimMat,
  );
  ropeBeam.position.set(0.25, 1.45, 0);
  ropeBeam.castShadow = true;
  const ropeArm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, 0.08, 0.08)),
    trimMat,
  );
  ropeArm.position.set(0.05, 2.86, 0);
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a760, roughness: 0.9 }));
  const ropeLine = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.55, 10)),
    ropeMat,
  );
  ropeLine.position.set(-0.1, 1.56, 0);
  climbBedGroup.add(ropeBeam, ropeArm, ropeLine);
  for (let k = 0; k < 5; k++) {
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), ropeMat);
    knot.position.set(-0.1, 0.5 + k * 0.48, 0);
    climbBedGroup.add(knot);
  }
  tagInteractive(climbBedGroup, 'climb_bedroom');
  addHitbox('climb_bedroom', [0.65, 2.8, 0.55], [3.5, 1.4, 2.65]);

  // 3. Leafy Potted Monstera Plant (back-right corner)
  const plantGroup = new THREE.Group();
  plantGroup.position.set(3.5, 0, -3.0);
  scene.add(plantGroup);
  const pot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.38, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e8b, roughness: 0.65 })),
  );
  pot.position.y = 0.19;
  pot.castShadow = true;
  plantGroup.add(pot);

  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ea864, roughness: 0.68 }));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.015, 0.55, 6)), leafMat);
    stem.position.set(Math.cos(a) * 0.08, 0.56, Math.sin(a) * 0.08);
    stem.rotation.z = Math.cos(a) * 0.35;
    stem.rotation.x = Math.sin(a) * 0.35;
    plantGroup.add(stem);

    const leaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), leafMat);
    leaf.scale.set(1.15, 0.15, 1.45);
    leaf.position.set(Math.cos(a) * 0.24, 0.78 + (i % 2) * 0.1, Math.sin(a) * 0.24);
    leaf.rotation.y = -a;
    leaf.castShadow = true;
    plantGroup.add(leaf);
  }

  // ==================== VANITY SIDE TABLE WITH FLOWER CROWN ====================
  const flowerTableGroup = new THREE.Group();
  flowerTableGroup.position.set(3.25, 0, 1.05);
  scene.add(flowerTableGroup);

  const sideTableTopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea8b68, roughness: 0.5 }));
  const tableTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 20)), sideTableTopMat);
  tableTop.position.y = 0.58;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.56, 12)), sideTableTopMat);
  tableLeg.position.y = 0.28;
  const tableFoot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 16)), shelfMat);
  tableFoot.position.y = 0.02;
  flowerTableGroup.add(tableTop, tableLeg, tableFoot);

  const flowerPropOnTable = new THREE.Group();
  flowerPropOnTable.position.set(0, 0.63, 0);
  const propVine = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.14, 0.016, 8, 22)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4d9b58, roughness: 0.7 })),
  );
  propVine.rotation.x = Math.PI / 2;
  flowerPropOnTable.add(propVine);
  const fColors = [0xf472b6, 0xfacc15, 0xfb7185, 0xc084fc, 0xfde047];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const fl = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.032, 8, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: fColors[i], roughness: 0.45 })),
    );
    fl.scale.set(1, 0.55, 1);
    fl.position.set(Math.cos(a) * 0.14, 0.015, Math.sin(a) * 0.14);
    flowerPropOnTable.add(fl);
  }
  flowerTableGroup.add(flowerPropOnTable);
  tagInteractive(flowerTableGroup, 'flowers');
  addHitbox('flowers', [0.75, 0.85, 0.75], [3.25, 0.42, 1.05]);

  // ==================== DREAM VISUALS ABOVE BED (VISIBLE WHEN SLEEPING) ====================
  const dreamGroup = new THREE.Group();
  dreamGroup.position.set(-2.2, 1.85, -1.9);
  dreamGroup.visible = false;
  scene.add(dreamGroup);

  const dreamBananas: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const db = createBananaMesh(
      trackMat(new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.85, roughness: 0.2 })),
      bananaTipMat,
      1.25,
    );
    const a = (i / 5) * Math.PI * 2;
    db.position.set(Math.cos(a) * 0.65, Math.sin(a) * 0.25, Math.sin(a) * 0.45);
    dreamGroup.add(db);
    dreamBananas.push(db);
  }

  const dreamKoala = new THREE.Group();
  const dkHead = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.16, 14, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, emissive: 0x9ca3af, emissiveIntensity: 0.35 })),
  );
  dreamKoala.add(dkHead);
  [-1, 1].forEach((s) => {
    const de = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.08, 10, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xe5e7eb, emissive: 0x9ca3af, emissiveIntensity: 0.3 })),
    );
    de.position.set(s * 0.15, 0.08, 0);
    dreamKoala.add(de);
  });
  const dkNose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 8)), koalaNoseMat);
  dkNose.position.set(0, -0.01, 0.15);
  dreamKoala.add(dkNose);
  dreamGroup.add(dreamKoala);

  // ==================== 3D FIREWORK SPARKLES GROUP ====================
  const fireworkGroup = new THREE.Group();
  fireworkGroup.visible = false;
  scene.add(fireworkGroup);

  // ==================== MONITA CHARACTER ====================
  const monita = createMonita(geometries, materials);
  monita.root.position.set(0.15, 0, 0.45);
  scene.add(monita.root);
  hitboxes.push(monita.monitaHitbox);

  return {
    monita,
    hitboxes,
    laptopLid,
    laptopScreenMat,
    skyMat,
    sunMesh,
    pillows,
    caveFairyLights,
    caveGlowLight,
    sleepBlanketBump,
    dreamGroup,
    dreamBananas,
    dreamKoala,
    roomLights: {
      key: keyLight,
      hemi: hemiLight,
      lamp: deskLampLight,
      fairy: fairyAmbLight,
    },
    bedroomSwitchKnob,
    flowerPropOnTable,
    koalaPlush,
    fireworkGroup,
    disposables: {
      geometries,
      materials,
      textures,
    },
  };
}
