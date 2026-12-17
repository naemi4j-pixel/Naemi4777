import * as THREE from 'three';
import { createBananaMesh } from './models';
import {
  createBananaTowelTexture,
  createBathTileTexture,
  createCardboardTexture,
  createHallRunnerTexture,
  createHallwayArtTexture,
  createKitchenFloorTexture,
  createLivingRugTexture,
  createWallpaperTexture,
  createWoodFloorTexture,
} from './textures';
import { InteractiveId } from '../types/game';

export interface HouseHandles {
  autoLamps: THREE.PointLight[];
  lampBulbs: THREE.MeshStandardMaterial[];
  cardboardBox: THREE.Group;
  rubberDuck: THREE.Group;
  toyGroup: THREE.Group;
  toyFloorHitbox: THREE.Mesh;
  toyFloorPos: THREE.Vector3;
  toyShelfPos: THREE.Vector3;
  tableSettingsGroup: THREE.Group;
  bathBubbles: THREE.Group;
  kitchenBubbles: THREE.Group;
  swingVinePivot: THREE.Group;
  swingRopePivot: THREE.Group;
}

function tagInteractive(obj: THREE.Object3D, id: InteractiveId) {
  obj.userData.interactiveId = id;
  obj.traverse((child) => {
    child.userData.interactiveId = id;
  });
}

export function buildConnectedHouse(
  scene: THREE.Scene,
  maxAnisotropy: number,
  hitboxes: THREE.Mesh[],
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  textures: THREE.Texture[],
): HouseHandles {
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

  // Shared Textures & Materials
  const woodTex = trackTex(createWoodFloorTexture(maxAnisotropy));
  const wallTex = trackTex(createWallpaperTexture(maxAnisotropy));
  const bathTileTex = trackTex(createBathTileTexture(maxAnisotropy));
  const kitchenTileTex = trackTex(createKitchenFloorTexture(maxAnisotropy));
  const hallRunnerTex = trackTex(createHallRunnerTexture(maxAnisotropy));
  const livingRugTex = trackTex(createLivingRugTexture(maxAnisotropy));
  const towelTex = trackTex(createBananaTowelTexture(maxAnisotropy));
  const boxTex = trackTex(createCardboardTexture(maxAnisotropy));
  const hallArt1Tex = trackTex(createHallwayArtTexture(maxAnisotropy, 1));
  const hallArt2Tex = trackTex(createHallwayArtTexture(maxAnisotropy, 2));

  const woodFloorMat = trackMat(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 }));
  const hallWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c7b5, roughness: 0.88 }));
  const bathWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb7ded3, roughness: 0.75 }));
  const kitchenWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6d5a8, roughness: 0.85 }));
  const livingWallMat = trackMat(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88 }));
  const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb67a4e, roughness: 0.52 }));
  const oakWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc28552, roughness: 0.52 }));
  const darkOakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x915b34, roughness: 0.58 }));
  const sageCabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x76b88e, roughness: 0.5 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.85 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3, metalness: 0.65 }));
  const ceramicMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf3eadc, roughness: 0.28 }));
  const pinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe65c8d, roughness: 0.55 }));
  const bananaYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 }));
  const bananaTipMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.7 }));

  const autoLamps: THREE.PointLight[] = [];
  const lampBulbs: THREE.MeshStandardMaterial[] = [];

  const createAutoLamp = (x: number, y: number, z: number, color = 0xffd79b, distance = 9) => {
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff0b3,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.25,
        roughness: 0.3,
      }),
    );
    const sconce = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), bulbMat);
    sconce.position.set(x, y, z);
    scene.add(sconce);

    const light = new THREE.PointLight(color, 0, distance, 1.5);
    light.position.set(x, y - 0.12, z);
    scene.add(light);
    autoLamps.push(light);
    lampBulbs.push(bulbMat);
  };

  // =========================================================================
  // 1. FLUR (HALLWAY): x in [-12.5, -4.0], z in [-1.6, 2.0]
  // =========================================================================
  const hallFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.5, 3.6)), woodFloorMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(-8.25, 0.002, 0.2);
  hallFloor.receiveShadow = true;
  scene.add(hallFloor);

  // Runner rug
  const runner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.8, 0.02, 1.35)),
    trackMat(new THREE.MeshStandardMaterial({ map: hallRunnerTex, roughness: 0.9 })),
  );
  runner.position.set(-8.25, 0.015, 0.15);
  runner.receiveShadow = true;
  scene.add(runner);

  // Hallway North Wall (with doorway to Bathroom at x in [-7.1, -5.0])
  const hallNorthW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 3.8, 0.16)), hallWallMat);
  hallNorthW.position.set(-9.85, 1.9, -1.68);
  hallNorthW.receiveShadow = true;
  const hallNorthE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 3.8, 0.16)), hallWallMat);
  hallNorthE.position.set(-4.5, 1.9, -1.68);
  hallNorthE.receiveShadow = true;
  const hallBathLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 1.45, 0.16)), hallWallMat);
  hallBathLintel.position.set(-6.05, 3.075, -1.68);
  scene.add(hallNorthW, hallNorthE, hallBathLintel);

  // Low cutaway curb along hallway south edge (stops flush at the living-room divider wall)
  const hallSouthCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.34, 0.24, 0.14)), trimMat);
  hallSouthCurb.position.set(-7.67, 0.12, 2.05);
  scene.add(hallSouthCurb);

  // Hallway Monita Gallery Art (clickable)
  const hallGalleryGroup = new THREE.Group();
  [
    { tex: hallArt1Tex, x: -8.3 },
    { tex: hallArt2Tex, x: -9.8 },
  ].forEach(({ tex, x }) => {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 1.04, 0.04)), oakWoodMat);
    frame.position.set(x, 2.05, -1.58);
    const art = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.74, 0.94)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })),
    );
    art.position.set(x, 2.05, -1.555);
    hallGalleryGroup.add(frame, art);
  });
  tagInteractive(hallGalleryGroup, 'hallway_decor');
  scene.add(hallGalleryGroup);
  addHitbox('hallway_decor', [2.5, 1.2, 0.3], [-9.05, 2.05, -1.5]);

  // Hallway Climbing Branch / Monkey Pole
  const climbHallGroup = new THREE.Group();
  climbHallGroup.position.set(-11.1, 0, -1.25);
  scene.add(climbHallGroup);
  const branchTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 2.75, 10)), darkOakMat);
  branchTrunk.position.y = 1.375;
  branchTrunk.castShadow = true;
  climbHallGroup.add(branchTrunk);
  for (let i = 0; i < 4; i++) {
    const peg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8)), oakWoodMat);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(i % 2 === 0 ? 0.12 : -0.12, 0.55 + i * 0.55, 0);
    climbHallGroup.add(peg);
  }
  tagInteractive(climbHallGroup, 'climb_hallway');
  addHitbox('climb_hallway', [0.65, 2.75, 0.6], [-11.1, 1.38, -1.25]);

  // Mystery Cardboard Box in Hallway (Monita hops in and hides!)
  const cardboardBox = new THREE.Group();
  cardboardBox.position.set(-8.5, 0, 1.28);
  scene.add(cardboardBox);
  const boxMat = trackMat(new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.85 }));
  const boxBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.56, 0.74)), boxMat);
  boxBody.position.y = 0.28;
  boxBody.castShadow = true;
  boxBody.receiveShadow = true;
  cardboardBox.add(boxBody);
  // Slightly open cardboard flaps
  const flapL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.02, 0.74)), boxMat);
  flapL.position.set(-0.37, 0.58, 0);
  flapL.rotation.z = 0.65;
  const flapR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.02, 0.74)), boxMat);
  flapR.position.set(0.37, 0.58, 0);
  flapR.rotation.z = -0.65;
  cardboardBox.add(flapL, flapR);
  tagInteractive(cardboardBox, 'cardboard_box');
  addHitbox('cardboard_box', [0.85, 0.75, 0.85], [-8.5, 0.38, 1.28]);

  createAutoLamp(-8.2, 2.65, -1.42);

  // =========================================================================
  // 2. BAD (BATHROOM): x in [-10.2, -4.4], z in [-7.2, -1.6]
  // =========================================================================
  const bathFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.8, 5.6)),
    trackMat(new THREE.MeshStandardMaterial({ map: bathTileTex, roughness: 0.45 })),
  );
  bathFloor.rotation.x = -Math.PI / 2;
  bathFloor.position.set(-7.3, 0.003, -4.4);
  bathFloor.receiveShadow = true;
  scene.add(bathFloor);

  // Bathroom walls
  const bathBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.96, 3.8, 0.16)), bathWallMat);
  bathBackWall.position.set(-7.3, 1.9, -7.28);
  bathBackWall.receiveShadow = true;
  const bathLeftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 5.6)), bathWallMat);
  bathLeftWall.position.set(-10.28, 1.9, -4.4);
  bathLeftWall.receiveShadow = true;
  const bathRightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 5.6)), bathWallMat);
  bathRightWall.position.set(-4.32, 1.9, -4.4);
  bathRightWall.receiveShadow = true;
  scene.add(bathBackWall, bathLeftWall, bathRightWall);

  // Bathtub + Water + Rubber Ducky
  const tubGroup = new THREE.Group();
  tubGroup.position.set(-8.85, 0, -6.2);
  scene.add(tubGroup);
  const tubOuter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.56, 1.15)), ceramicMat);
  tubOuter.position.y = 0.28;
  tubOuter.castShadow = true;
  tubOuter.receiveShadow = true;
  const waterMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.78, 0.9)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.15, transparent: true, opacity: 0.85 })),
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 0.57;
  const tubFaucet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 10)), chromeMat);
  tubFaucet.position.set(-0.88, 0.68, 0);
  tubGroup.add(tubOuter, waterMesh, tubFaucet);
  tagInteractive(tubGroup, 'bathtub');
  addHitbox('bathtub', [2.1, 0.8, 1.2], [-8.85, 0.4, -6.2]);

  // Cute Little Yellow Rubber Ducky floating in bathtub!
  const rubberDuck = new THREE.Group();
  rubberDuck.position.set(-8.65, 0.61, -6.12);
  scene.add(rubberDuck);
  const duckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
  const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
  const duckBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 12, 10)), duckMat);
  duckBody.scale.set(1.25, 0.85, 0.95);
  const duckHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 12, 10)), duckMat);
  duckHead.position.set(0.075, 0.095, 0);
  const duckBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.025, 0.055, 8)), beakMat);
  duckBeak.rotation.z = -Math.PI / 2;
  duckBeak.position.set(0.145, 0.09, 0);
  rubberDuck.add(duckBody, duckHead, duckBeak);
  tagInteractive(rubberDuck, 'rubber_duck');
  addHitbox('rubber_duck', [0.35, 0.35, 0.35], [-8.65, 0.65, -6.12]);

  // Shower in back-right corner of Bathroom
  const showerGroup = new THREE.Group();
  showerGroup.position.set(-5.25, 0, -6.3);
  scene.add(showerGroup);
  const showerTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.1, 1.3)), ceramicMat);
  showerTray.position.y = 0.05;
  const showerPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 2.05, 8)), chromeMat);
  showerPipe.position.set(0.48, 1.08, -0.45);
  const showerHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.08, 0.05, 14)), chromeMat);
  showerHead.position.set(0.28, 2.08, -0.35);
  const glassWallMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xcffafe, transparent: true, opacity: 0.32, roughness: 0.1 }),
  );
  const showerGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 2.1, 1.26)), glassWallMat);
  showerGlass.position.set(-0.62, 1.1, 0);
  showerGroup.add(showerTray, showerPipe, showerHead, showerGlass);
  tagInteractive(showerGroup, 'shower');
  addHitbox('shower', [1.35, 2.1, 1.35], [-5.25, 1.05, -6.3]);

  // Pink Towel with Bananas on Bathroom Wall
  const towelGroup = new THREE.Group();
  towelGroup.position.set(-7.15, 1.38, -7.12);
  scene.add(towelGroup);
  const towelBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 8)), brassMat);
  towelBar.rotation.z = Math.PI / 2;
  towelBar.position.y = 0.28;
  const towelMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.62, 0.04)),
    trackMat(new THREE.MeshStandardMaterial({ map: towelTex, roughness: 0.9 })),
  );
  towelGroup.add(towelBar, towelMesh);
  tagInteractive(towelGroup, 'banana_towel');
  addHitbox('banana_towel', [0.8, 0.8, 0.25], [-7.15, 1.38, -7.08]);

  // Toilet on Bathroom Left Wall
  const toiletGroup = new THREE.Group();
  toiletGroup.position.set(-9.45, 0, -3.45);
  scene.add(toiletGroup);
  const tBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.18, 0.42, 14)), ceramicMat);
  tBase.position.y = 0.21;
  tBase.castShadow = true;
  const tSeat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 16)), pinkMat);
  tSeat.position.y = 0.44;
  const tTank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.56, 0.44)), ceramicMat);
  tTank.position.set(-0.22, 0.62, 0);
  tTank.castShadow = true;
  toiletGroup.add(tBase, tSeat, tTank);
  tagInteractive(toiletGroup, 'toilet');
  addHitbox('toilet', [0.75, 0.95, 0.65], [-9.45, 0.48, -3.45]);

  // Bathroom Vanity Sink, Mirror, Toothbrush & Hairbrush (on Right Wall of Bathroom)
  const bathVanity = new THREE.Group();
  bathVanity.position.set(-4.85, 0, -3.8);
  scene.add(bathVanity);
  const vanityCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.82, 1.55)), sageCabMat);
  vanityCab.position.y = 0.41;
  vanityCab.castShadow = true;
  const vanityTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.06, 1.6)), ceramicMat);
  vanityTop.position.y = 0.84;
  const basin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.18, 0.1, 16)), ceramicMat);
  basin.position.set(-0.04, 0.89, 0);
  const sinkTap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8)), chromeMat);
  sinkTap.position.set(0.22, 0.98, 0);

  // Big Mirror above Sink
  const mirrorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.05, 1.15)), brassMat);
  mirrorFrame.position.set(0.39, 1.65, 0);
  const mirrorGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.02, 0.92)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd9f2f7, metalness: 0.9, roughness: 0.08 })),
  );
  mirrorGlass.rotation.y = -Math.PI / 2;
  mirrorGlass.position.set(0.355, 1.65, 0);
  bathVanity.add(vanityCab, vanityTop, basin, sinkTap, mirrorFrame, mirrorGlass);
  tagInteractive(bathVanity, 'bath_sink');
  addHitbox('bath_sink', [0.85, 1.8, 0.85], [-4.85, 1.1, -3.8]);

  // Toothbrush in Pink Cup
  const tbGroup = new THREE.Group();
  tbGroup.position.set(-4.72, 0.87, -3.22);
  scene.add(tbGroup);
  const tbCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 12)), pinkMat);
  tbCup.position.y = 0.055;
  const tbHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8)), bananaYellowMat);
  tbHandle.position.set(0, 0.14, 0);
  tbHandle.rotation.z = 0.18;
  tbGroup.add(tbCup, tbHandle);
  tagInteractive(tbGroup, 'toothbrush');
  addHitbox('toothbrush', [0.34, 0.42, 0.34], [-4.72, 1.0, -3.22]);

  // Hairbrush beside Mirror
  const hbGroup = new THREE.Group();
  hbGroup.position.set(-4.75, 0.89, -4.35);
  scene.add(hbGroup);
  const hbPad = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 8)), pinkMat);
  hbPad.scale.set(0.9, 0.38, 1.35);
  const hbHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.014, 0.14, 8)), oakWoodMat);
  hbHandle.rotation.x = Math.PI / 2;
  hbHandle.position.z = 0.13;
  hbGroup.add(hbPad, hbHandle);
  tagInteractive(hbGroup, 'hairbrush');
  addHitbox('hairbrush', [0.34, 0.34, 0.4], [-4.75, 0.96, -4.35]);

  // Foam bubbles around sink while brushing teeth
  const bathBubbles = new THREE.Group();
  bathBubbles.position.set(-5.0, 1.02, -3.8);
  bathBubbles.visible = false;
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.032 + (i % 3) * 0.012, 8, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.15 })),
    );
    b.position.set((Math.random() - 0.5) * 0.25, Math.random() * 0.22, (Math.random() - 0.5) * 0.25);
    bathBubbles.add(b);
  }
  scene.add(bathBubbles);

  createAutoLamp(-5.3, 2.38, -3.8);

  // =========================================================================
  // 3. KÜCHE (KITCHEN): x in [-20.0, -12.5], z in [-4.8, 2.2]
  // =========================================================================
  const kitchenFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(7.5, 7.0)),
    trackMat(new THREE.MeshStandardMaterial({ map: kitchenTileTex, roughness: 0.55 })),
  );
  kitchenFloor.rotation.x = -Math.PI / 2;
  kitchenFloor.position.set(-16.25, 0.002, -1.3);
  kitchenFloor.receiveShadow = true;
  scene.add(kitchenFloor);

  // Kitchen Back & Left & Right (with doorway to Flur at z in [-1.1, 1.5]) Walls
  const kBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.66, 3.8, 0.16)), kitchenWallMat);
  kBackWall.position.set(-16.25, 1.9, -4.88);
  kBackWall.receiveShadow = true;
  const kLeftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 7.0)), kitchenWallMat);
  kLeftWall.position.set(-20.08, 1.9, -1.3);
  kLeftWall.receiveShadow = true;
  const kRightWallN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 3.7)), kitchenWallMat);
  kRightWallN.position.set(-12.48, 1.9, -2.95);
  const kRightWallS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 0.7)), kitchenWallMat);
  kRightWallS.position.set(-12.48, 1.9, 1.85);
  const kDoorLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.45, 2.6)), kitchenWallMat);
  kDoorLintel.position.set(-12.48, 3.075, 0.2);
  scene.add(kBackWall, kLeftWall, kRightWallN, kRightWallS, kDoorLintel);

  // Kitchen Base Cabinets + Counters along Back & Left Walls
  const backCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.85, 0.92)), sageCabMat);
  backCab.position.set(-17.0, 0.425, -4.3);
  backCab.castShadow = true;
  backCab.receiveShadow = true;
  const backCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.9, 0.06, 0.98)), oakWoodMat);
  backCounter.position.set(-17.0, 0.88, -4.3);
  backCounter.receiveShadow = true;

  const leftCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.85, 4.1)), sageCabMat);
  leftCab.position.set(-19.45, 0.425, -1.8);
  leftCab.castShadow = true;
  leftCab.receiveShadow = true;
  const leftCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.06, 4.2)), oakWoodMat);
  leftCounter.position.set(-19.45, 0.88, -1.8);
  scene.add(backCab, backCounter, leftCab, leftCounter);

  // Detailed Cabinet Doors & Drawers with Properly Sized Brass Bar Handles (Back Wall & Left Counter)
  const drawersGroup = new THREE.Group();
  const makeBarHandle = (w: number, h: number, d: number, x: number, y: number, z: number, rotY = 0) => {
    const hg = new THREE.Group();
    hg.position.set(x, y, z);
    hg.rotation.y = rotY;
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), brassMat);
    bar.position.z = 0.032;
    hg.add(bar);
    const postOffset = w > h ? w * 0.36 : h * 0.36;
    const p1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.035, 8)), brassMat);
    p1.rotation.x = Math.PI / 2;
    p1.position.set(w > h ? -postOffset : 0, w > h ? 0 : -postOffset, 0.015);
    const p2 = p1.clone();
    p2.position.set(w > h ? postOffset : 0, w > h ? 0 : postOffset, 0.015);
    hg.add(p1, p2);
    return hg;
  };

  // Back wall drawers & lower cabinet doors (around oven at x = -16.35)
  [-19.15, -18.2, -17.3, -15.35, -14.4].forEach((cx) => {
    const doorPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.52, 0.04)), sageCabMat);
    doorPanel.position.set(cx, 0.31, -3.82);
    const doorHandle = makeBarHandle(0.036, 0.24, 0.036, cx + 0.24, 0.35, -3.8);
    const drawerFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.2, 0.04)), oakWoodMat);
    drawerFace.position.set(cx, 0.72, -3.82);
    const drawerHandle = makeBarHandle(0.32, 0.036, 0.036, cx, 0.72, -3.8);
    drawersGroup.add(doorPanel, doorHandle, drawerFace, drawerHandle);
  });

  // Left counter drawers & lower cabinet doors (facing +X at x = -18.97)
  [-3.25, -2.25, -1.25, -0.25].forEach((cz) => {
    const lDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.52, 0.84)), sageCabMat);
    lDoor.position.set(-18.97, 0.31, cz);
    const lDoorHandle = makeBarHandle(0.036, 0.24, 0.036, -18.95, 0.35, cz + 0.26, Math.PI / 2);
    const lDrawer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.2, 0.84)), oakWoodMat);
    lDrawer.position.set(-18.97, 0.72, cz);
    const lDrawerHandle = makeBarHandle(0.34, 0.036, 0.036, -18.95, 0.72, cz, Math.PI / 2);
    drawersGroup.add(lDoor, lDoorHandle, lDrawer, lDrawerHandle);
  });

  tagInteractive(drawersGroup, 'kitchen_drawers');
  scene.add(drawersGroup);
  addHitbox('kitchen_drawers', [1.95, 0.9, 0.55], [-14.9, 0.55, -3.95]);
  addHitbox('kitchen_drawers', [0.45, 0.9, 3.6], [-18.98, 0.55, -1.75]);

  // Hanging Wall Cabinets (Hängeschränke über den Arbeitsplatten) with Large Bar Handles
  for (let i = 0; i < 3; i++) {
    const ux = -18.8 + i * 1.48;
    const upperCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.84, 0.54)), sageCabMat);
    upperCab.position.set(ux, 2.22, -4.5);
    upperCab.castShadow = true;
    const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.8, 0.02)), darkOakMat);
    seam.position.set(ux, 2.22, -4.22);
    const uHandleL = makeBarHandle(0.036, 0.25, 0.036, ux - 0.14, 2.1, -4.22);
    const uHandleR = makeBarHandle(0.036, 0.25, 0.036, ux + 0.14, 2.1, -4.22);
    scene.add(upperCab, seam, uHandleL, uHandleR);
  }
  const leftUpperCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.84, 2.7)), sageCabMat);
  leftUpperCab.position.set(-19.72, 2.22, -1.7);
  leftUpperCab.castShadow = true;
  scene.add(leftUpperCab);
  [-2.5, -1.85, -1.55, -0.9].forEach((uz) => {
    scene.add(makeBarHandle(0.036, 0.25, 0.036, -19.44, 2.1, uz, Math.PI / 2));
  });

  // Kitchen Sink with Plates & Sponge
  const kSinkGroup = new THREE.Group();
  kSinkGroup.position.set(-18.2, 0.91, -4.25);
  scene.add(kSinkGroup);
  const kSinkBasin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.06, 0.62)), chromeMat);
  const kFaucet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8)), chromeMat);
  kFaucet.position.set(0, 0.18, -0.25);
  const sponge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.06, 0.09)), bananaYellowMat);
  sponge.position.set(0.28, 0.04, 0.12);
  const plateStack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14)), ceramicMat);
  plateStack.position.set(-0.28, 0.06, 0.05);
  kSinkGroup.add(kSinkBasin, kFaucet, sponge, plateStack);
  tagInteractive(kSinkGroup, 'kitchen_sink');
  addHitbox('kitchen_sink', [1.05, 0.65, 0.85], [-18.2, 1.05, -4.2]);

  const kitchenBubbles = new THREE.Group();
  kitchenBubbles.position.set(-18.2, 1.12, -4.2);
  kitchenBubbles.visible = false;
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.032 + (i % 3) * 0.01, 8, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.15 })),
    );
    b.position.set((Math.random() - 0.5) * 0.4, Math.random() * 0.2, (Math.random() - 0.5) * 0.3);
    kitchenBubbles.add(b);
  }
  scene.add(kitchenBubbles);

  // Stove & Oven at (-16.3, 0, -4.28)
  const stoveGroup = new THREE.Group();
  stoveGroup.position.set(-16.35, 0, -4.25);
  scene.add(stoveGroup);
  const stoveTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.04, 0.72)), trackMat(new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.35 })));
  stoveTop.position.y = 0.92;
  stoveGroup.add(stoveTop);
  [
    [-0.22, -0.15],
    [0.22, -0.15],
    [-0.22, 0.15],
    [0.22, 0.15],
  ].forEach(([bx, bz]) => {
    const burner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14)), chromeMat);
    burner.position.set(bx, 0.95, bz);
    stoveGroup.add(burner);
  });
  const potMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.13, 0.18, 14)), pinkMat);
  potMesh.position.set(-0.22, 1.05, -0.15);
  stoveGroup.add(potMesh);
  tagInteractive(stoveGroup, 'stove');
  addHitbox('stove', [0.95, 0.55, 0.85], [-16.35, 1.05, -4.25]);

  const ovenDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.84, 0.55, 0.06)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.3, metalness: 0.4 })),
  );
  ovenDoor.position.set(-16.35, 0.42, -3.82);
  const ovenWindow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.62, 0.3)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfdba74, emissive: 0xf59e0b, emissiveIntensity: 0.35 })),
  );
  ovenWindow.position.set(-16.35, 0.45, -3.785);
  scene.add(ovenDoor, ovenWindow);
  tagInteractive(ovenDoor, 'oven');
  addHitbox('oven', [0.92, 0.65, 0.45], [-16.35, 0.45, -3.9]);

  // Retro Mint-Rose Fridge at (-13.55, 0, -4.18)
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(-13.55, 0, -4.18);
  scene.add(fridgeGroup);
  const fridgeBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.02, 2.05, 0.92)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x93d5c0, roughness: 0.32 })),
  );
  fridgeBody.position.y = 1.025;
  fridgeBody.castShadow = true;
  const fHandleTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.34, 0.06)), chromeMat);
  fHandleTop.position.set(-0.36, 1.52, 0.48);
  const fHandleBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.45, 0.06)), chromeMat);
  fHandleBot.position.set(-0.36, 0.85, 0.48);
  const fMagnet = createBananaMesh(bananaYellowMat, bananaTipMat, 0.55);
  fMagnet.position.set(0.14, 1.58, 0.475);
  fridgeGroup.add(fridgeBody, fHandleTop, fHandleBot, fMagnet);
  tagInteractive(fridgeGroup, 'fridge');
  addHitbox('fridge', [1.15, 2.1, 1.05], [-13.55, 1.05, -4.18]);

  // Big Wooden Dining Table + 4 Clickable Chairs
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-15.85, 0, -0.75);
  scene.add(tableGroup);
  const dTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.08, 1.55)), oakWoodMat);
  dTop.position.y = 0.76;
  dTop.castShadow = true;
  dTop.receiveShadow = true;
  tableGroup.add(dTop);
  [
    [-0.86, -0.62],
    [0.86, -0.62],
    [-0.86, 0.62],
    [0.86, 0.62],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.74, 10)), darkOakMat);
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = true;
    tableGroup.add(leg);
  });

  // Table Settings (Plates, Knives, Forks — visible after clicking kitchen drawers!)
  const tableSettingsGroup = new THREE.Group();
  tableSettingsGroup.visible = false;
  tableGroup.add(tableSettingsGroup);
  const placeOffsets: [number, number, number][] = [
    [0, -0.52, 0],
    [0, 0.52, Math.PI],
    [-0.76, 0, Math.PI / 2],
    [0.76, 0, -Math.PI / 2],
  ];
  placeOffsets.forEach(([px, pz, rotY]) => {
    const place = new THREE.Group();
    place.position.set(px, 0.81, pz);
    place.rotation.y = rotY;
    const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.02, 16)), ceramicMat);
    const fork = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.012, 0.22)), chromeMat);
    fork.position.set(-0.22, 0.01, 0);
    const knife = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.012, 0.24)), chromeMat);
    knife.position.set(0.22, 0.01, 0);
    place.add(plate, fork, knife);
    tableSettingsGroup.add(place);
  });

  // 4 Clickable Wooden Chairs around Dining Table
  const chairConfigs: { id: InteractiveId; x: number; z: number; rotY: number }[] = [
    { id: 'chair_1', x: -15.85, z: -1.9, rotY: 0 },
    { id: 'chair_2', x: -15.85, z: 0.4, rotY: Math.PI },
    { id: 'chair_3', x: -17.22, z: -0.75, rotY: Math.PI / 2 },
    { id: 'chair_4', x: -14.48, z: -0.75, rotY: -Math.PI / 2 },
  ];
  chairConfigs.forEach(({ id, x, z, rotY }) => {
    const ch = new THREE.Group();
    ch.position.set(x, 0, z);
    ch.rotation.y = rotY;
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.06, 0.48)), oakWoodMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.48, 0.06)), darkOakMat);
    back.position.set(0, 0.72, -0.21);
    back.castShadow = true;
    [
      [-0.2, -0.2],
      [0.2, -0.2],
      [-0.2, 0.2],
      [0.2, 0.2],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.02, 0.44, 8)), darkOakMat);
      leg.position.set(lx, 0.22, lz);
      ch.add(leg);
    });
    ch.add(seat, back);
    tagInteractive(ch, id);
    scene.add(ch);
    addHitbox(id, [0.56, 0.96, 0.56], [x, 0.48, z]);
  });

  createAutoLamp(-16.0, 2.95, -1.2, 0xffe4ad, 11);

  // =========================================================================
  // 4. OFFENES WOHNZIMMER (LIVING ROOM): x in [-20.0, -11.5], z in [2.2, 9.4]
  // =========================================================================
  const livingFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.5, 7.2)), woodFloorMat);
  livingFloor.rotation.x = -Math.PI / 2;
  livingFloor.position.set(-15.75, 0.002, 5.8);
  livingFloor.receiveShadow = true;
  scene.add(livingFloor);

  // Living Room Rug
  const livingRug = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.02, 3.6)),
    trackMat(new THREE.MeshStandardMaterial({ map: livingRugTex, roughness: 0.92 })),
  );
  livingRug.position.set(-15.5, 0.015, 5.9);
  livingRug.receiveShadow = true;
  scene.add(livingRug);

  // Living Room Left, Right & Back Walls (with wide open Garden Doorway at x in [-19.15, -17.35])
  const livLeftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 7.2)), livingWallMat);
  livLeftWall.position.set(-20.08, 1.9, 5.8);
  livLeftWall.receiveShadow = true;

  const livBackWallW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 3.8, 0.16)), livingWallMat);
  livBackWallW.position.set(-19.62, 1.9, 9.48);
  livBackWallW.receiveShadow = true;
  const livBackWallE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.95, 3.8, 0.16)), livingWallMat);
  livBackWallE.position.set(-14.39, 1.9, 9.48);
  livBackWallE.receiveShadow = true;
  const livGardenLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.82, 1.35, 0.16)), livingWallMat);
  livGardenLintel.position.set(-18.25, 3.125, 9.48);

  // Garden Doorway Timber Frame & Swung-Open Wooden Door
  const gDoorTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 0.12, 0.24)), trimMat);
  gDoorTop.position.set(-18.25, 2.48, 9.48);
  const gDoorPostL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 2.48, 0.24)), trimMat);
  gDoorPostL.position.set(-19.16, 1.24, 9.48);
  const gDoorPostR = gDoorPostL.clone();
  gDoorPostR.position.x = -17.34;
  const openGardenDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 2.38, 0.08)), oakWoodMat);
  openGardenDoor.position.set(-19.22, 1.19, 10.02);
  openGardenDoor.rotation.y = Math.PI * 0.42;
  openGardenDoor.castShadow = true;
  const gDoorKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), brassMat);
  gDoorKnob.position.set(-19.34, 1.12, 10.45);
  tagInteractive(openGardenDoor, 'garden_door');
  addHitbox('garden_door', [1.8, 2.4, 0.9], [-18.25, 1.2, 9.6]);

  const livRightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.8, 7.2)), livingWallMat);
  livRightWall.position.set(-11.42, 1.9, 5.8);
  livRightWall.receiveShadow = true;

  // Solid full-height divider wall closing the corner between Hallway (z <= 2.0) and Living Room (z >= 2.2)
  const hallLivDividerWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.06, 3.8, 0.2)),
    [hallWallMat, kitchenWallMat, hallWallMat, hallWallMat, livingWallMat, hallWallMat],
  );
  hallLivDividerWall.position.set(-11.87, 1.9, 2.1);
  hallLivDividerWall.receiveShadow = true;

  // Open Archway Overhead Beam between Kitchen & Living Room (x in [-20.0, -12.40])
  const archBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.45, 0.24)), trimMat);
  archBeam.position.set(-16.2, 3.55, 2.2);
  scene.add(
    livLeftWall,
    livBackWallW,
    livBackWallE,
    livGardenLintel,
    gDoorTop,
    gDoorPostL,
    gDoorPostR,
    openGardenDoor,
    gDoorKnob,
    livRightWall,
    hallLivDividerWall,
    archBeam,
  );

  // Big Plush Living Room Couch (facing +X)
  const couchGroup = new THREE.Group();
  couchGroup.position.set(-18.2, 0, 6.3);
  scene.add(couchGroup);
  const couchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdf5887, roughness: 0.78 }));
  const couchCushionMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.8 }));
  const cBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.44, 2.45)), couchMat);
  cBase.position.y = 0.22;
  cBase.castShadow = true;
  cBase.receiveShadow = true;
  const cBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.92, 2.45)), couchMat);
  cBack.position.set(-0.46, 0.46, 0);
  cBack.castShadow = true;
  const cArmN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.62, 0.24)), couchMat);
  cArmN.position.set(0, 0.31, -1.12);
  const cArmS = cArmN.clone();
  cArmS.position.z = 1.12;
  const cCush1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.14, 0.96)), couchCushionMat);
  cCush1.position.set(0.08, 0.46, -0.49);
  const cCush2 = cCush1.clone();
  cCush2.position.z = 0.49;
  couchGroup.add(cBase, cBack, cArmN, cArmS, cCush1, cCush2);
  tagInteractive(couchGroup, 'couch');
  addHitbox('couch', [1.3, 0.95, 2.5], [-18.2, 0.48, 6.3]);

  // Wooden Coffee Table
  const coffeeTable = new THREE.Group();
  coffeeTable.position.set(-15.35, 0, 6.25);
  scene.add(coffeeTable);
  const ctTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.07, 1.45)), oakWoodMat);
  ctTop.position.y = 0.42;
  ctTop.castShadow = true;
  ctTop.receiveShadow = true;
  coffeeTable.add(ctTop);
  [
    [-0.45, -0.58],
    [0.45, -0.58],
    [-0.45, 0.58],
    [0.45, 0.58],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.4, 8)), darkOakMat);
    leg.position.set(lx, 0.2, lz);
    coffeeTable.add(leg);
  });

  // Real Bible (Einheitsübersetzung) resting prominently on the Wooden Coffee Table
  const bibleGroup = new THREE.Group();
  bibleGroup.position.set(-15.35, 0.456, 6.25);
  bibleGroup.rotation.y = 0.22;
  scene.add(bibleGroup);

  const bibleLeatherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c1a24, roughness: 0.58 }));
  const biblePagesMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7ecd5, roughness: 0.78 }));
  const bibleGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.26, metalness: 0.72 }));
  const bibleRibbonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 }));

  const bBottomCover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.012, 0.44)), bibleLeatherMat);
  bBottomCover.position.y = 0.006;
  bBottomCover.castShadow = true;
  const bPages = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.295, 0.056, 0.41)), biblePagesMat);
  bPages.position.set(0.008, 0.04, 0);
  const bTopCover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.012, 0.44)), bibleLeatherMat);
  bTopCover.position.y = 0.074;
  bTopCover.castShadow = true;
  const bSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.08, 0.44)), bibleLeatherMat);
  bSpine.position.set(-0.155, 0.04, 0);
  // Embossed golden cross on the Bible front cover
  const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.006, 0.145)), bibleGoldMat);
  crossV.position.set(0.015, 0.082, -0.01);
  const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.006, 0.018)), bibleGoldMat);
  crossH.position.set(0.015, 0.082, -0.045);
  // Decorative golden border trim & spine bands
  const spineBand1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.082, 0.014)), bibleGoldMat);
  spineBand1.position.set(-0.155, 0.04, -0.14);
  const spineBand2 = spineBand1.clone();
  spineBand2.position.z = 0.14;
  // Silk bookmark ribbon sticking out the bottom page edge
  const ribbon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.005, 0.14)), bibleRibbonMat);
  ribbon.position.set(0.02, 0.024, 0.25);
  ribbon.rotation.y = 0.14;

  bibleGroup.add(bBottomCover, bPages, bTopCover, bSpine, crossV, crossH, spineBand1, spineBand2, ribbon);
  tagInteractive(bibleGroup, 'bible');
  addHitbox('bible', [0.68, 0.34, 0.78], [-15.35, 0.56, 6.25]);

  // Living Room Book & Toy Shelves (along z = 8.75)
  const livShelf = new THREE.Group();
  livShelf.position.set(-14.85, 0, 8.75);
  scene.add(livShelf);
  const sBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.05, 0.08)), darkOakMat);
  sBack.position.set(0, 1.025, 0.36);
  const sSideL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 2.05, 0.78)), oakWoodMat);
  sSideL.position.set(-1.85, 1.025, 0);
  const sSideR = sSideL.clone();
  sSideR.position.x = 1.85;
  const sMid = sSideL.clone();
  sMid.position.x = 0.0;
  livShelf.add(sBack, sSideL, sSideR, sMid);

  [0.12, 0.72, 1.34, 1.98].forEach((sy) => {
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.75, 0.06, 0.76)), oakWoodMat);
    plank.position.set(0, sy, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    livShelf.add(plank);
  });

  // 4 Clickable Books ("Koalas", "Bananen", "Menschen", "Monitas Welt")
  const bookSpecs: { id: InteractiveId; color: number; x: number; y: number }[] = [
    { id: 'book_koalas', color: 0x64748b, x: -16.1, y: 1.56 },
    { id: 'book_bananas', color: 0xfacc15, x: -15.82, y: 1.56 },
    { id: 'book_humans', color: 0x38bdf8, x: -15.54, y: 1.56 },
    { id: 'book_monita', color: 0xec4899, x: -15.26, y: 1.56 },
  ];
  bookSpecs.forEach(({ id, color, x, y }) => {
    const book = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.38, 0.34)),
      trackMat(new THREE.MeshStandardMaterial({ color, roughness: 0.5 })),
    );
    book.position.set(x, y, 8.7);
    book.castShadow = true;
    tagInteractive(book, id);
    scene.add(book);
    addHitbox(id, [0.24, 0.44, 0.44], [x, y, 8.65]);
  });

  // Highlighted Empty Shelf Slot for Putting Away the Toy!
  const shelfSlotPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.85, 0.03, 0.55)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 })),
  );
  shelfSlotPlate.position.set(-13.95, 0.76, 8.72);
  tagInteractive(shelfSlotPlate, 'toy_shelf_slot');
  scene.add(shelfSlotPlate);
  addHitbox('toy_shelf_slot', [1.1, 0.56, 0.65], [-13.95, 1.0, 8.68]);

  // Monkey Toy (starts on floor at (-15.5, 0.14, 4.35), moves into shelf at (-13.95, 0.9, 8.7))
  const toyFloorPos = new THREE.Vector3(-15.5, 0.16, 4.35);
  const toyShelfPos = new THREE.Vector3(-13.95, 0.92, 8.68);
  const toyGroup = new THREE.Group();
  toyGroup.position.copy(toyFloorPos);
  scene.add(toyGroup);

  const ringColors = [0xef4444, 0xfacc15, 0x22c55e, 0xec4899];
  const toyPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.34, 10)), oakWoodMat);
  toyPole.position.y = 0.04;
  toyGroup.add(toyPole);
  ringColors.forEach((rc, idx) => {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.14 - idx * 0.022, 0.032, 10, 18)),
      trackMat(new THREE.MeshStandardMaterial({ color: rc, roughness: 0.4 })),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.06 + idx * 0.062;
    ring.castShadow = true;
    toyGroup.add(ring);
  });
  const toyTopMonkey = createBananaMesh(bananaYellowMat, bananaTipMat, 0.75);
  toyTopMonkey.position.y = 0.24;
  toyGroup.add(toyTopMonkey);
  tagInteractive(toyGroup, 'toy_floor');
  const toyFloorHitbox = addHitbox('toy_floor', [0.55, 0.55, 0.55], [toyFloorPos.x, 0.28, toyFloorPos.z]);

  // Living Room Tall Climbing Tree / Jungle Tower
  const climbLivGroup = new THREE.Group();
  climbLivGroup.position.set(-12.15, 0, 3.85);
  scene.add(climbLivGroup);
  const cTreeBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.1, 0.72)), oakWoodMat);
  cTreeBase.position.y = 0.05;
  const cTreePost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.085, 2.35, 12)), darkOakMat);
  cTreePost.position.y = 1.18;
  cTreePost.castShadow = true;
  const cPlatform1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 16)), pinkMat);
  cPlatform1.position.set(-0.18, 1.15, 0);
  const cPlatform2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 16)), sageCabMat);
  cPlatform2.position.set(0.05, 2.25, 0);
  climbLivGroup.add(cTreeBase, cTreePost, cPlatform1, cPlatform2);
  tagInteractive(climbLivGroup, 'climb_livingroom');
  addHitbox('climb_livingroom', [0.85, 2.4, 0.85], [-12.15, 1.2, 3.85]);

  // Living Room Swinging Jungle Vine (Liane) at (-12.25, 3.55, 6.95)
  const vineBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.12, 0.14)), darkOakMat);
  vineBeam.position.set(-12.35, 3.55, 6.95);
  scene.add(vineBeam);

  const swingVinePivot = new THREE.Group();
  swingVinePivot.position.set(-12.25, 3.55, 6.95);
  scene.add(swingVinePivot);

  const vineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8a47, roughness: 0.75 }));
  const vineLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x58b85b, roughness: 0.6 }));
  const vineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, -0.65, 0.04),
    new THREE.Vector3(-0.05, -1.35, -0.04),
    new THREE.Vector3(0.02, -2.05, 0),
  ]);
  const vineStem = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(vineCurve, 18, 0.042, 8, false)), vineMat);
  vineStem.castShadow = true;
  swingVinePivot.add(vineStem);
  for (let i = 0; i < 6; i++) {
    const lf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), vineLeafMat);
    lf.scale.set(1.4, 0.25, 0.85);
    lf.position.set(i % 2 === 0 ? 0.1 : -0.1, -0.35 - i * 0.28, 0);
    lf.rotation.z = i % 2 === 0 ? -0.4 : 0.4;
    swingVinePivot.add(lf);
  }
  const vineGrip = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.09, 0.024, 8, 16)), bananaYellowMat);
  vineGrip.position.set(0.02, -2.12, 0);
  swingVinePivot.add(vineGrip);
  tagInteractive(swingVinePivot, 'living_vine');
  addHitbox('living_vine', [0.75, 2.4, 0.75], [-12.25, 2.25, 6.95]);

  // Living Room Swinging Rope (Seil) at (-17.35, 3.55, 3.65)
  const ropeCrossBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.12, 0.14)), darkOakMat);
  ropeCrossBeam.position.set(-17.4, 3.55, 3.65);
  scene.add(ropeCrossBeam);

  const swingRopePivot = new THREE.Group();
  swingRopePivot.position.set(-17.35, 3.55, 3.65);
  scene.add(swingRopePivot);

  const swingRopeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a760, roughness: 0.88 }));
  const swingRopeCord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 2.1, 10)), swingRopeMat);
  swingRopeCord.position.y = -1.05;
  swingRopeCord.castShadow = true;
  swingRopePivot.add(swingRopeCord);
  for (let k = 0; k < 4; k++) {
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.062, 8, 8)), swingRopeMat);
    knot.position.y = -0.5 - k * 0.48;
    swingRopePivot.add(knot);
  }
  const ropeSeatRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.032, 10, 18)), pinkMat);
  ropeSeatRing.rotation.x = Math.PI / 2;
  ropeSeatRing.position.y = -2.14;
  swingRopePivot.add(ropeSeatRing);
  tagInteractive(swingRopePivot, 'living_rope');
  addHitbox('living_rope', [0.75, 2.4, 0.75], [-17.35, 2.25, 3.65]);

  createAutoLamp(-19.1, 2.15, 8.7, 0xffd599, 12);

  return {
    autoLamps,
    lampBulbs,
    cardboardBox,
    rubberDuck,
    toyGroup,
    toyFloorHitbox,
    toyFloorPos,
    toyShelfPos,
    tableSettingsGroup,
    bathBubbles,
    kitchenBubbles,
    swingVinePivot,
    swingRopePivot,
  };
}
