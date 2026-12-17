import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildConnectedGarden, GardenHandles } from '../three/gardenBuilder';
import { buildConnectedHouse, HouseHandles } from '../three/houseBuilder';
import { buildMonitasRoom, RoomHandles } from '../three/models';
import { houseNavGrid } from '../three/pathfinding';
import { InteractiveId, MonitaAction, MonitaMood, RoomId, TimeOfDay } from '../types/game';
import { soundEngine } from '../utils/sound';

export type CameraPreset = RoomId | 'house';

export type ClimbableId =
  | 'climb_bedroom'
  | 'climb_hallway'
  | 'climb_livingroom'
  | 'garden_tree_small'
  | 'garden_tree_medium'
  | 'garden_tree_tall'
  | 'garden_tree_high';

interface RoomViewportProps {
  pendingCommand: { id: InteractiveId; seq: number } | null;
  lightsOff: boolean;
  bedroomManualLightOff: boolean;
  pillowCaveOpen: boolean;
  flowerCrownOn: boolean;
  laptopOpen: boolean;
  toyInShelf: boolean;
  tableIsSet: boolean;
  inBox: boolean;
  bananaPlantGrown: boolean;
  activeChairId: 'chair_1' | 'chair_2' | 'chair_3' | 'chair_4' | null;
  activeClimbId: ClimbableId | null;
  activeSwingId: 'living_vine' | 'living_rope' | null;
  actionState: MonitaAction;
  mood: MonitaMood;
  timeOfDay: TimeOfDay;
  expressionSeq: number;
  fireworkSeq: number;
  cameraPreset: CameraPreset;
  cameraPresetSeq: number;
  onStartWalk: (id: InteractiveId) => void;
  onStartFloorWalk: () => void;
  onStartTreehouseRoam: () => void;
  onArriveAtObject: (id: InteractiveId) => void;
  onActionFinished: (action: 'climbing' | 'swinging' | 'walking' | 'descend_treehouse') => void;
  onTreehouseChange: (onTreehouse: boolean) => void;
  onMonitaClick: () => void;
  onHoverChange: (id: InteractiveId | null) => void;
}

const TARGET_SPOTS: Record<
  InteractiveId,
  { pos: [number, number, number]; lookAt: [number, number, number] }
> = {
  // Bedroom
  bed: { pos: [-1.15, 0, -1.75], lookAt: [-2.25, 0.5, -2.05] },
  pillows: { pos: [-1.15, 0, -1.85], lookAt: [-2.2, 0.7, -2.1] },
  koala: { pos: [-1.15, 0, -2.3], lookAt: [-2.72, 0.75, -2.32] },
  diary: { pos: [2.72, 0, -1.45], lookAt: [2.78, 0.85, -2.02] },
  laptop: { pos: [2.05, 0, -1.48], lookAt: [2.14, 0.9, -2.23] },
  window: { pos: [0.4, 0, -2.55], lookAt: [0.4, 2.2, -3.5] },
  poster_koala: { pos: [-1.05, 0, -2.55], lookAt: [-1.05, 2.1, -3.5] },
  poster_tree: { pos: [1.55, 0, -2.55], lookAt: [1.85, 2.1, -3.5] },
  bananas: { pos: [-2.75, 0, 2.1], lookAt: [-3.55, 1.0, 2.15] },
  flowers: { pos: [2.55, 0, 1.05], lookAt: [3.25, 0.65, 1.05] },
  bedroom_switch: { pos: [-3.48, 0, -1.22], lookAt: [-3.97, 1.28, -1.22] },
  prayer_spot: { pos: [-2.25, 0, -0.35], lookAt: [-2.25, 0.55, -1.9] },
  climb_bedroom: { pos: [3.16, 0, 2.65], lookAt: [3.5, 1.4, 2.65] },
  // Hallway
  cardboard_box: { pos: [-8.5, 0, 0.52], lookAt: [-8.5, 0.35, 1.28] },
  climb_hallway: { pos: [-11.1, 0, -0.78], lookAt: [-11.1, 1.38, -1.25] },
  hallway_decor: { pos: [-9.05, 0, -0.95], lookAt: [-9.05, 2.0, -1.58] },
  // Bathroom
  bath_sink: { pos: [-5.95, 0, -3.8], lookAt: [-4.55, 1.45, -3.8] },
  toothbrush: { pos: [-5.95, 0, -3.45], lookAt: [-4.55, 1.45, -3.5] },
  hairbrush: { pos: [-5.95, 0, -4.12], lookAt: [-4.55, 1.45, -4.1] },
  toilet: { pos: [-8.65, 0, -3.45], lookAt: [-9.45, 0.45, -3.45] },
  shower: { pos: [-6.15, 0, -6.1], lookAt: [-5.25, 1.1, -6.3] },
  bathtub: { pos: [-8.55, 0, -5.18], lookAt: [-8.85, 0.4, -6.2] },
  rubber_duck: { pos: [-8.55, 0, -5.18], lookAt: [-8.65, 0.65, -6.12] },
  banana_towel: { pos: [-7.15, 0, -6.05], lookAt: [-7.15, 1.38, -7.12] },
  // Kitchen
  fridge: { pos: [-13.55, 0, -3.05], lookAt: [-13.55, 1.1, -4.18] },
  kitchen_sink: { pos: [-18.2, 0, -3.15], lookAt: [-18.2, 1.0, -4.25] },
  kitchen_drawers: { pos: [-14.9, 0, -3.15], lookAt: [-14.9, 0.65, -3.85] },
  stove: { pos: [-16.35, 0, -3.15], lookAt: [-16.35, 1.0, -4.25] },
  oven: { pos: [-16.35, 0, -3.15], lookAt: [-16.35, 0.45, -3.85] },
  chair_1: { pos: [-15.85, 0, -2.38], lookAt: [-15.85, 0.5, -1.9] },
  chair_2: { pos: [-15.85, 0, 0.88], lookAt: [-15.85, 0.5, 0.4] },
  chair_3: { pos: [-17.72, 0, -0.75], lookAt: [-17.22, 0.5, -0.75] },
  chair_4: { pos: [-13.98, 0, -0.75], lookAt: [-14.48, 0.5, -0.75] },
  // Living room
  couch: { pos: [-17.1, 0, 6.3], lookAt: [-18.2, 0.5, 6.3] },
  toy_floor: { pos: [-15.5, 0, 3.85], lookAt: [-15.5, 0.25, 4.35] },
  toy_shelf_slot: { pos: [-13.95, 0, 7.88], lookAt: [-13.95, 0.92, 8.68] },
  book_koalas: { pos: [-16.1, 0, 7.88], lookAt: [-16.1, 1.56, 8.7] },
  book_bananas: { pos: [-15.82, 0, 7.88], lookAt: [-15.82, 1.56, 8.7] },
  book_humans: { pos: [-15.54, 0, 7.88], lookAt: [-15.54, 1.56, 8.7] },
  book_monita: { pos: [-15.26, 0, 7.88], lookAt: [-15.26, 1.56, 8.7] },
  climb_livingroom: { pos: [-12.82, 0, 3.85], lookAt: [-12.15, 1.2, 3.85] },
  living_vine: { pos: [-12.25, 0, 6.35], lookAt: [-12.25, 1.8, 6.95] },
  living_rope: { pos: [-17.35, 0, 4.3], lookAt: [-17.35, 1.8, 3.65] },
  bible: { pos: [-16.25, 0, 6.25], lookAt: [-15.35, 0.55, 6.25] },
  // Garden
  garden_door: { pos: [-18.15, 0, 10.65], lookAt: [-15.5, 0.8, 13.5] },
  treehouse_climb: { pos: [-19.05, 0, 17.5], lookAt: [-20.4, 2.5, 17.5] },
  treehouse_telescope: { pos: [-19.05, 0, 17.5], lookAt: [-19.15, 3.85, 16.45] },
  garden_flowers: { pos: [-13.2, 0, 13.85], lookAt: [-13.2, 0.3, 12.6] },
  banana_plant: { pos: [-10.0, 0, 13.85], lookAt: [-10.4, 0.85, 12.8] },
  garden_hammock: { pos: [-14.7, 0, 18.6], lookAt: [-14.7, 0.9, 19.6] },
  garden_shelf: { pos: [-16.1, 0, 12.05], lookAt: [-16.1, 1.0, 11.15] },
  butterfly_bush: { pos: [-10.75, 0, 17.6], lookAt: [-9.5, 1.0, 17.6] },
  garden_tree_small: { pos: [-8.95, 0, 11.4], lookAt: [-8.0, 1.0, 11.4] },
  garden_tree_medium: { pos: [-8.75, 0, 14.8], lookAt: [-7.8, 1.5, 14.8] },
  garden_tree_tall: { pos: [-17.65, 0, 21.4], lookAt: [-18.6, 2.0, 21.4] },
  garden_tree_high: { pos: [-10.85, 0, 21.2], lookAt: [-9.8, 2.4, 21.2] },
  monita: { pos: [0, 0, 0], lookAt: [0, 0, 1] },
};

const CHAIR_SEATS: Record<
  'chair_1' | 'chair_2' | 'chair_3' | 'chair_4',
  { x: number; z: number; yaw: number }
> = {
  chair_1: { x: -15.85, z: -1.9, yaw: 0 },
  chair_2: { x: -15.85, z: 0.4, yaw: Math.PI },
  chair_3: { x: -17.22, z: -0.75, yaw: Math.PI / 2 },
  chair_4: { x: -14.48, z: -0.75, yaw: -Math.PI / 2 },
};

const CLIMB_SPOTS: Record<
  ClimbableId,
  { baseX: number; baseZ: number; poleX: number; poleZ: number; yaw: number; maxY: number }
> = {
  climb_bedroom: { baseX: 3.16, baseZ: 2.65, poleX: 3.36, poleZ: 2.65, yaw: Math.PI / 2, maxY: 1.55 },
  climb_hallway: { baseX: -11.1, baseZ: -0.78, poleX: -11.1, poleZ: -1.04, yaw: Math.PI, maxY: 1.48 },
  climb_livingroom: { baseX: -12.82, baseZ: 3.85, poleX: -12.42, poleZ: 3.85, yaw: Math.PI / 2, maxY: 1.45 },
  garden_tree_small: { baseX: -8.95, baseZ: 11.4, poleX: -8.32, poleZ: 11.4, yaw: Math.PI / 2, maxY: 1.02 },
  garden_tree_medium: { baseX: -8.75, baseZ: 14.8, poleX: -8.14, poleZ: 14.8, yaw: Math.PI / 2, maxY: 1.78 },
  garden_tree_tall: { baseX: -17.65, baseZ: 21.4, poleX: -18.24, poleZ: 21.4, yaw: -Math.PI / 2, maxY: 2.48 },
  garden_tree_high: { baseX: -10.85, baseZ: 21.2, poleX: -10.22, poleZ: 21.2, yaw: Math.PI / 2, maxY: 3.12 },
};

const SWING_SPOTS: Record<
  'living_vine' | 'living_rope',
  { pivotX: number; pivotY: number; pivotZ: number; baseX: number; baseZ: number; length: number; axis: 'x' | 'z'; yaw: number }
> = {
  living_vine: { pivotX: -12.25, pivotY: 3.55, pivotZ: 6.95, baseX: -12.25, baseZ: 6.35, length: 2.15, axis: 'x', yaw: 0 },
  living_rope: { pivotX: -17.35, pivotY: 3.55, pivotZ: 3.65, baseX: -17.35, baseZ: 4.3, length: 2.15, axis: 'z', yaw: Math.PI / 2 },
};

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  bedroom: { pos: [0.3, 3.15, 5.45], target: [0, 1.05, -0.95] },
  hallway: { pos: [-8.25, 3.85, 5.1], target: [-8.25, 0.95, -0.1] },
  bathroom: { pos: [-7.3, 4.35, 0.65], target: [-7.3, 0.85, -4.65] },
  kitchen: { pos: [-16.05, 4.45, 4.5], target: [-16.05, 0.95, -1.7] },
  livingroom: { pos: [-15.75, 3.9, 1.35], target: [-15.85, 0.95, 6.2] },
  garden: { pos: [-5.6, 6.1, 17.5], target: [-15.8, 1.4, 15.8] },
  house: { pos: [-4.5, 19.2, 24.5], target: [-11.5, 0.6, 7.2] },
};

// Reusable scratch math objects (zero GC inside animation loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _deckPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -3.29);
const _floorHit = new THREE.Vector3();
const _deckHit = new THREE.Vector3();
const _noseWorld = new THREE.Vector3();

function isTreehouseWalkable(x: number, z: number): boolean {
  const onBalcony = x >= -19.86 && x <= -18.88 && z >= 16.08 && z <= 18.92;
  const inDoorway = x >= -20.15 && x <= -19.75 && z >= 16.92 && z <= 18.08;
  const inCabin = x >= -21.82 && x <= -20.02 && z >= 16.36 && z <= 18.64;
  if (!onBalcony && !inDoorway && !inCabin) return false;
  const dxTel = x + 19.15;
  const dzTel = z - 16.45;
  if (dxTel * dxTel + dzTel * dzTel < 0.34 * 0.34) return false;
  return true;
}

const _skyTopGoal = new THREE.Color();
const _skyHorizonGoal = new THREE.Color();
const _skyBottomGoal = new THREE.Color();
const _targetKeyColor = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetWindowSky = new THREE.Color();

interface FireworkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, lambda * dt);
}

export default function RoomViewport({
  pendingCommand,
  lightsOff,
  bedroomManualLightOff,
  pillowCaveOpen,
  flowerCrownOn,
  laptopOpen,
  toyInShelf,
  tableIsSet,
  inBox,
  bananaPlantGrown,
  activeChairId,
  activeClimbId,
  activeSwingId,
  actionState,
  mood,
  timeOfDay,
  expressionSeq,
  fireworkSeq,
  cameraPreset,
  cameraPresetSeq,
  onStartWalk,
  onStartFloorWalk,
  onStartTreehouseRoam,
  onArriveAtObject,
  onActionFinished,
  onTreehouseChange,
  onMonitaClick,
  onHoverChange,
}: RoomViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef({
    lightsOff,
    bedroomManualLightOff,
    pillowCaveOpen,
    flowerCrownOn,
    laptopOpen,
    toyInShelf,
    tableIsSet,
    inBox,
    bananaPlantGrown,
    activeChairId,
    activeClimbId,
    activeSwingId,
    actionState,
    mood,
    timeOfDay,
    cameraPreset,
  });
  stateRef.current = {
    lightsOff,
    bedroomManualLightOff,
    pillowCaveOpen,
    flowerCrownOn,
    laptopOpen,
    toyInShelf,
    tableIsSet,
    inBox,
    bananaPlantGrown,
    activeChairId,
    activeClimbId,
    activeSwingId,
    actionState,
    mood,
    timeOfDay,
    cameraPreset,
  };

  const callbacksRef = useRef({
    onStartWalk,
    onStartFloorWalk,
    onStartTreehouseRoam,
    onArriveAtObject,
    onActionFinished,
    onTreehouseChange,
    onMonitaClick,
    onHoverChange,
  });
  callbacksRef.current = {
    onStartWalk,
    onStartFloorWalk,
    onStartTreehouseRoam,
    onArriveAtObject,
    onActionFinished,
    onTreehouseChange,
    onMonitaClick,
    onHoverChange,
  };

  const walkQueueRef = useRef<{
    id: InteractiveId | null;
    waypoints: [number, number][];
    waypointIdx: number;
    lookTarget: THREE.Vector3 | null;
    needPathCompute: boolean;
    destX: number;
    destZ: number;
    active: boolean;
    onDeck?: boolean;
  } | null>(null);

  const cameraMoveRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.bedroom.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.bedroom.target),
  });

  const fireworkRequestRef = useRef(0);
  const expressionRequestRef = useRef(0);
  const lastCommandSeqRef = useRef(0);
  const lastCamSeqRef = useRef(0);
  const lastFireworkSeqRef = useRef(0);
  const lastExpressionSeqRef = useRef(0);

  if (pendingCommand && pendingCommand.seq !== lastCommandSeqRef.current) {
    lastCommandSeqRef.current = pendingCommand.seq;
    if (pendingCommand.id !== 'monita') {
      if (pendingCommand.id === 'cardboard_box' && inBox) {
        walkQueueRef.current = null;
        onArriveAtObject('cardboard_box');
      } else {
        const spot = TARGET_SPOTS[pendingCommand.id];
        walkQueueRef.current = {
          id: pendingCommand.id,
          waypoints: [[spot.pos[0], spot.pos[2]]],
          waypointIdx: 0,
          lookTarget: new THREE.Vector3(...spot.lookAt),
          needPathCompute: true,
          destX: spot.pos[0],
          destZ: spot.pos[2],
          active: true,
        };
      }
    }
  }

  const userCamOverrideRef = useRef(false);

  if (cameraPresetSeq !== lastCamSeqRef.current) {
    lastCamSeqRef.current = cameraPresetSeq;
    userCamOverrideRef.current = true;
    const preset = CAMERA_PRESETS[cameraPreset];
    cameraMoveRef.current = {
      active: true,
      pos: new THREE.Vector3(...preset.pos),
      target: new THREE.Vector3(...preset.target),
    };
  }

  if (fireworkSeq !== lastFireworkSeqRef.current) {
    lastFireworkSeqRef.current = fireworkSeq;
    fireworkRequestRef.current += 1;
  }

  if (expressionSeq !== lastExpressionSeqRef.current) {
    lastExpressionSeqRef.current = expressionSeq;
    expressionRequestRef.current += 1;
  }

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7cc4f5);
    scene.fog = new THREE.FogExp2(0x9bd7fb, 0.0055);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 180);
    camera.position.set(...CAMERA_PRESETS.bedroom.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const handles: RoomHandles = buildMonitasRoom(scene, maxAnisotropy);
    const house: HouseHandles = buildConnectedHouse(
      scene,
      maxAnisotropy,
      handles.hitboxes,
      handles.disposables.geometries,
      handles.disposables.materials,
      handles.disposables.textures,
    );
    const garden: GardenHandles = buildConnectedGarden(
      scene,
      handles.hitboxes,
      handles.disposables.geometries,
      handles.disposables.materials,
      handles.disposables.textures,
    );

    // Widen key light shadow frustum slightly to cover the house + garden gracefully
    handles.roomLights.key.shadow.camera.left = -26;
    handles.roomLights.key.shadow.camera.right = 8;
    handles.roomLights.key.shadow.camera.top = 26;
    handles.roomLights.key.shadow.camera.bottom = -10;
    handles.roomLights.key.shadow.camera.far = 42;
    handles.roomLights.key.position.set(4, 14, 10);
    handles.roomLights.key.shadow.camera.updateProjectionMatrix();

    // =========================================================================
    // DYNAMIC SKY DOME BACKGROUND (Morning / Day / Evening / Night) + STARS + SUN/MOON
    // =========================================================================
    const skyUniforms = {
      uTopColor: { value: new THREE.Color(0x3a8ee6) },
      uHorizonColor: { value: new THREE.Color(0x9bd7fb) },
      uBottomColor: { value: new THREE.Color(0x5f9c54) },
    };
    const skyDomeGeo = new THREE.SphereGeometry(95, 32, 20);
    const skyDomeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos - vec3(-10.0, 0.0, 8.0)).y;
          vec3 col = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.55, max(h, 0.0)));
          col = mix(col, uBottomColor, smoothstep(0.0, -0.32, min(h, 0.0)));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    skyDome.position.set(-10, 0, 8);
    scene.add(skyDome);

    const starCount = 300;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 80;
      starPositions[i * 3] = -10 + r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = Math.max(2, r * Math.cos(phi));
      starPositions[i * 3 + 2] = 8 + r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff8d6,
      size: 0.6,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const skySunGeo = new THREE.SphereGeometry(2.6, 20, 16);
    const skySunMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false });
    const skySun = new THREE.Mesh(skySunGeo, skySunMat);
    scene.add(skySun);

    const skyMoonGeo = new THREE.SphereGeometry(1.9, 18, 14);
    const skyMoonMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false });
    const skyMoon = new THREE.Mesh(skyMoonGeo, skyMoonMat);
    scene.add(skyMoon);

    const walkRingGeo = new THREE.RingGeometry(0.16, 0.25, 24);
    const walkRingMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const walkRing = new THREE.Mesh(walkRingGeo, walkRingMat);
    walkRing.rotation.x = -Math.PI / 2;
    walkRing.position.y = 0.025;
    scene.add(walkRing);
    let walkRingTimer = 0;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(...CAMERA_PRESETS.bedroom.target);
    controls.minDistance = 1.6;
    controls.maxDistance = 36.0;
    controls.minPolarAngle = 0.08;
    controls.maxPolarAngle = Math.PI * 0.82;
    controls.screenSpacePanning = true;
    controls.update();

    controls.addEventListener('start', () => {
      cameraMoveRef.current.active = false;
    });

    // Keyboard WASD / Arrow Keys for direct real-time steering
    const keysHeld = new Set<string>();
    let spaceHopTimer = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        keysHeld.add(e.code);
      } else if (e.code === 'Space') {
        spaceHopTimer = 0.35;
        soundEngine.playPop();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;
    let currentHovered: InteractiveId | null = null;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const onDeck = handles.monita.root.position.y > 2.75;
      const hits = raycaster
        .intersectObjects(handles.hitboxes, false)
        .filter((h) => !(onDeck && h.object.userData.interactiveId === 'treehouse_climb'));
      const nextId = hits.length > 0 ? (hits[0].object.userData.interactiveId as InteractiveId) : null;
      if (nextId !== currentHovered) {
        currentHovered = nextId;
        renderer.domElement.style.cursor = nextId ? 'pointer' : 'grab';
        callbacksRef.current.onHoverChange(nextId);
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dx = ev.clientX - pointerDownPos.x;
      const dy = ev.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return;

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const onDeck = handles.monita.root.position.y > 2.75;
      const hits = raycaster
        .intersectObjects(handles.hitboxes, false)
        .filter((h) => !(onDeck && h.object.userData.interactiveId === 'treehouse_climb'));
      if (hits.length > 0) {
        const id = hits[0].object.userData.interactiveId as InteractiveId;
        soundEngine.playClick();
        if (id === 'monita') {
          callbacksRef.current.onMonitaClick();
          return;
        }
        if (id === 'cardboard_box' && stateRef.current.inBox) {
          walkQueueRef.current = null;
          callbacksRef.current.onArriveAtObject('cardboard_box');
          return;
        }
        callbacksRef.current.onStartWalk(id);
        const spot = TARGET_SPOTS[id];
        walkQueueRef.current = {
          id,
          waypoints: [[spot.pos[0], spot.pos[2]]],
          waypointIdx: 0,
          lookTarget: new THREE.Vector3(...spot.lookAt),
          needPathCompute: true,
          destX: spot.pos[0],
          destZ: spot.pos[2],
          active: true,
        };
        return;
      }

      if (onDeck && raycaster.ray.intersectPlane(_deckPlane, _deckHit)) {
        if (isTreehouseWalkable(_deckHit.x, _deckHit.z)) {
          soundEngine.playClick();
          walkRing.position.set(_deckHit.x, 3.305, _deckHit.z);
          walkRingTimer = 0.65;
          callbacksRef.current.onStartTreehouseRoam();
          const curX = handles.monita.root.position.x;
          const crossingDoor = (curX < -19.95 && _deckHit.x > -19.95) || (curX > -19.95 && _deckHit.x < -19.95);
          const deckWaypoints: [number, number][] = crossingDoor
            ? [
                [-19.95, 17.5],
                [_deckHit.x, _deckHit.z],
              ]
            : [[_deckHit.x, _deckHit.z]];
          walkQueueRef.current = {
            id: null,
            waypoints: deckWaypoints,
            waypointIdx: 0,
            lookTarget: null,
            needPathCompute: false,
            destX: _deckHit.x,
            destZ: _deckHit.z,
            active: true,
            onDeck: true,
          };
          return;
        }
      }

      if (raycaster.ray.intersectPlane(_groundPlane, _floorHit)) {
        if (houseNavGrid.isPointWalkable(_floorHit.x, _floorHit.z)) {
          soundEngine.playClick();
          walkRing.position.set(_floorHit.x, 0.025, _floorHit.z);
          walkRingTimer = 0.65;
          callbacksRef.current.onStartFloorWalk();
          walkQueueRef.current = {
            id: null,
            waypoints: [[_floorHit.x, _floorHit.z]],
            waypointIdx: 0,
            lookTarget: null,
            needPathCompute: true,
            destX: _floorHit.x,
            destZ: _floorHit.z,
            active: true,
          };
        }
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 3D Fireworks Pool
    const fwParticles: FireworkParticle[] = [];
    const fwGeo = new THREE.OctahedronGeometry(0.055, 0);
    const fwColors = [0xfde047, 0xf472b6, 0x38bdf8, 0x4ade80, 0xfb923c];
    const fwMats = fwColors.map((c) => new THREE.MeshBasicMaterial({ color: c }));

    const spawnFireworkBurst = () => {
      handles.fireworkGroup.visible = true;
      for (let b = 0; b < 3; b++) {
        const cx = (b - 1) * 1.45;
        const cy = 2.05 + (b % 2) * 0.45;
        const cz = -0.55;
        for (let i = 0; i < 18; i++) {
          const mat = fwMats[(i + b) % fwMats.length];
          const m = new THREE.Mesh(fwGeo, mat);
          m.position.set(cx, cy, cz);
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.random() * Math.PI;
          const speed = 1.2 + Math.random() * 1.8;
          handles.fireworkGroup.add(m);
          fwParticles.push({
            mesh: m,
            vel: new THREE.Vector3(
              Math.sin(phi) * Math.cos(theta) * speed,
              Math.cos(phi) * speed + 1.1,
              Math.sin(phi) * Math.sin(theta) * speed,
            ),
            life: 1.5 + Math.random() * 0.8,
          });
        }
      }
    };

    let handledFw = 0;
    let handledExpr = 0;
    let exprTimer = 0;
    let exprMode = 0;
    let climbClock = 0;
    let lastClimbState = false;
    let swingClock = 0;
    let lastSwingState = false;
    let stumbleClock = 0;
    let lastStumbleState = false;
    let chaseClock = 0;
    let lastChaseState = false;
    let stepTimer = 0;
    let walkPhase = 0;
    let blinkTimer = 2.5;
    let boxHopTimer = 0;
    let boxExitTimer = 0;
    let wasInBox = false;
    let keyWasMoving = false;
    let wasInTreehouseCam = false;
    let lastReportedOnTreehouse = false;
    let savedCamBeforeTreehouse: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let fireflyGlobalAlpha = 0;
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;
      const st = stateRef.current;
      const m = handles.monita;

      if (walkRingTimer > 0) {
        walkRingTimer = Math.max(0, walkRingTimer - dt);
        walkRingMat.opacity = (walkRingTimer / 0.65) * 0.85;
        const s = 1 + (1 - walkRingTimer / 0.65) * 0.55;
        walkRing.scale.set(s, s, 1);
      } else {
        walkRingMat.opacity = 0;
      }

      if (handledExpr < expressionRequestRef.current) {
        handledExpr = expressionRequestRef.current;
        exprMode = (exprMode + 1) % 4;
        exprTimer = 2.4;
      }
      if (exprTimer > 0) exprTimer = Math.max(0, exprTimer - dt);

      // 1. Camera Preset Smooth Interpolation + Treehouse Elevated View + Sky-Look Support
      const isTreehouseAction =
        st.actionState === 'treehouse_lookout' ||
        st.actionState === 'telescope_watching' ||
        st.actionState === 'treehouse_roam';
      const nearTreehouse = Math.hypot(m.root.position.x + 20.0, m.root.position.z - 17.5) < 3.6;
      const monitaHighInTreehouse = m.root.position.y > 2.2 && nearTreehouse;
      const showTreehouseCanopyHide =
        isTreehouseAction || monitaHighInTreehouse || (st.actionState === 'descending_treehouse' && m.root.position.y > 1.0);

      garden.treehouseCanopy.visible = !showTreehouseCanopyHide;

      const wantTreehouseCam = isTreehouseAction || monitaHighInTreehouse;
      if (wantTreehouseCam && !wasInTreehouseCam) {
        wasInTreehouseCam = true;
        userCamOverrideRef.current = false;
        if (!savedCamBeforeTreehouse) {
          savedCamBeforeTreehouse = {
            pos: camera.position.clone(),
            target: controls.target.clone(),
          };
        }
        cameraMoveRef.current = {
          active: true,
          pos: new THREE.Vector3(-13.4, 7.35, 20.9),
          target: new THREE.Vector3(-19.55, 3.75, 17.45),
        };
      } else if (!wantTreehouseCam && wasInTreehouseCam && m.root.position.y < 1.35 && st.actionState !== 'descending_treehouse') {
        wasInTreehouseCam = false;
        if (!userCamOverrideRef.current) {
          const restore = savedCamBeforeTreehouse ?? {
            pos: new THREE.Vector3(...CAMERA_PRESETS.garden.pos),
            target: new THREE.Vector3(...CAMERA_PRESETS.garden.target),
          };
          cameraMoveRef.current = {
            active: true,
            pos: restore.pos,
            target: restore.target,
          };
        }
        savedCamBeforeTreehouse = null;
      }

      const activeWalkNow = walkQueueRef.current;
      const showTreehouseUi =
        isTreehouseAction ||
        (m.root.position.y > 2.75 &&
          nearTreehouse &&
          st.actionState !== 'descending_treehouse' &&
          !(activeWalkNow && activeWalkNow.active && !activeWalkNow.onDeck));
      if (showTreehouseUi !== lastReportedOnTreehouse) {
        lastReportedOnTreehouse = showTreehouseUi;
        callbacksRef.current.onTreehouseChange(showTreehouseUi);
      }

      if (cameraMoveRef.current.active) {
        _camGoalPos.copy(cameraMoveRef.current.pos);
        _camGoalTarget.copy(cameraMoveRef.current.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 4.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 4.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 4.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 4.5, dt);
        if (camera.position.distanceTo(_camGoalPos) < 0.04) {
          cameraMoveRef.current.active = false;
        }
      }
      controls.update();
      if (camera.position.y < 0.48) {
        const lift = 0.48 - camera.position.y;
        camera.position.y = 0.48;
        controls.target.y = Math.min(18.0, controls.target.y + lift);
      }
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.4, 18.0);

      // 2. Flower Crown, Table Settings, Toy Shelf Position & Bubbles Visibility
      m.flowerCrown.visible = st.flowerCrownOn;
      handles.flowerPropOnTable.visible = !st.flowerCrownOn;
      house.tableSettingsGroup.visible = st.tableIsSet;
      house.bathBubbles.visible = st.actionState === 'brushing_teeth';
      house.kitchenBubbles.visible = st.actionState === 'washing_dishes';

      const toyGoal = st.toyInShelf ? house.toyShelfPos : house.toyFloorPos;
      house.toyGroup.position.x = THREE.MathUtils.damp(house.toyGroup.position.x, toyGoal.x, 7, dt);
      house.toyGroup.position.y = THREE.MathUtils.damp(house.toyGroup.position.y, toyGoal.y, 7, dt);
      house.toyGroup.position.z = THREE.MathUtils.damp(house.toyGroup.position.z, toyGoal.z, 7, dt);
      house.toyFloorHitbox.position.y = st.toyInShelf ? -50 : 0.28;

      if (st.actionState === 'playing_toy' && !st.toyInShelf) {
        house.toyGroup.rotation.y += dt * 4.5;
        house.toyGroup.rotation.z = Math.sin(elapsed * 8) * 0.16;
      } else {
        house.toyGroup.rotation.z = THREE.MathUtils.damp(house.toyGroup.rotation.z, 0, 6, dt);
      }

      house.rubberDuck.position.y = 0.61 + Math.sin(elapsed * 3.2) * 0.018;
      house.rubberDuck.rotation.z = Math.sin(elapsed * 2.4) * 0.08;

      // Garden Banana Plant Growth & Watering Can Animation
      const bananaScale = st.bananaPlantGrown ? 1.25 : 0.52;
      for (let i = 0; i < garden.bananaBunches.length; i++) {
        const b = garden.bananaBunches[i];
        const s = THREE.MathUtils.damp(b.scale.x, bananaScale, 3.5, dt);
        b.scale.setScalar(s);
      }

      const isWatering = st.actionState === 'watering_plant';
      garden.waterDroplets.visible = isWatering;
      if (isWatering) {
        garden.wateringCan.position.x = THREE.MathUtils.damp(garden.wateringCan.position.x, -10.05, 8, dt);
        garden.wateringCan.position.y = THREE.MathUtils.damp(garden.wateringCan.position.y, 0.72, 8, dt);
        garden.wateringCan.position.z = THREE.MathUtils.damp(garden.wateringCan.position.z, 13.35, 8, dt);
        garden.wateringCan.rotation.z = THREE.MathUtils.damp(garden.wateringCan.rotation.z, 0.65, 8, dt);
        garden.waterDroplets.children.forEach((drop, idx) => {
          drop.position.y = -((elapsed * 1.4 + idx * 0.12) % 0.55);
        });
      } else {
        garden.wateringCan.position.x = THREE.MathUtils.damp(garden.wateringCan.position.x, garden.wateringCanHome.x, 7, dt);
        garden.wateringCan.position.y = THREE.MathUtils.damp(garden.wateringCan.position.y, garden.wateringCanHome.y, 7, dt);
        garden.wateringCan.position.z = THREE.MathUtils.damp(garden.wateringCan.position.z, garden.wateringCanHome.z, 7, dt);
        garden.wateringCan.rotation.z = THREE.MathUtils.damp(garden.wateringCan.rotation.z, 0, 7, dt);
      }

      // Hammock gentle sway (extra gentle rock when Monita is lying inside)
      const hammockAmp = st.actionState === 'hammock_swing' ? 0.22 : 0.035;
      garden.hammockPivot.rotation.x = Math.sin(elapsed * 2.1) * hammockAmp;

      // Garden Butterflies fluttering around flowering bush
      const bfSpeedMul = st.timeOfDay === 'night' ? 0.35 : 1.0;
      for (let i = 0; i < garden.butterflies.length; i++) {
        const bf = garden.butterflies[i];
        const a = elapsed * bf.speed * bfSpeedMul + bf.phase;
        bf.group.position.set(
          bf.center.x + Math.sin(a) * bf.radius,
          bf.center.y + Math.sin(a * 2.1) * 0.24,
          bf.center.z + Math.cos(a * 0.85) * bf.radius,
        );
        bf.group.rotation.y = -a + Math.PI / 2;
        const flap = Math.sin(elapsed * 16 + bf.phase) * 0.68;
        bf.leftWing.rotation.y = flap;
        bf.rightWing.rotation.y = -flap;
      }

      // 3. Laptop Lid & Screen Glow
      const targetLidRot = st.laptopOpen ? -0.18 : 0.42;
      handles.laptopLid.rotation.x = THREE.MathUtils.damp(handles.laptopLid.rotation.x, targetLidRot, 7, dt);
      handles.laptopScreenMat.emissiveIntensity = THREE.MathUtils.damp(
        handles.laptopScreenMat.emissiveIntensity,
        st.laptopOpen ? 0.65 : 0.22,
        6,
        dt,
      );

      // 4. Dynamic Sky Background + Time-of-Day Lighting + Auto Lamps + Garden Fairy Lights & Fireflies
      const isNight = st.timeOfDay === 'night';
      const isEvening = st.timeOfDay === 'evening';
      const isMorning = st.timeOfDay === 'morning';
      const autoLampOn = isEvening || isNight;

      let keyIntensity = 1.65;
      let hemiIntensity = 0.92;
      let starTargetOpacity = 0;
      let sunOrbitAngle = 1.25;

      if (isMorning) {
        _skyTopGoal.setHex(0x639cd9);
        _skyHorizonGoal.setHex(0xf9c5a2);
        _skyBottomGoal.setHex(0x88b07b);
        _targetKeyColor.setHex(0xffe5bd);
        _targetHemiSky.setHex(0xffe6d4);
        _targetWindowSky.setHex(0xfef3c7);
        keyIntensity = 1.48;
        hemiIntensity = 0.88;
        starTargetOpacity = 0.05;
        sunOrbitAngle = 0.52;
      } else if (st.timeOfDay === 'day') {
        _skyTopGoal.setHex(0x2e82d8);
        _skyHorizonGoal.setHex(0x9bd7fb);
        _skyBottomGoal.setHex(0x6ea86d);
        _targetKeyColor.setHex(0xfff6e5);
        _targetHemiSky.setHex(0xdce8ff);
        _targetWindowSky.setHex(0xe0f2fe);
        keyIntensity = 1.68;
        hemiIntensity = 0.96;
        starTargetOpacity = 0;
        sunOrbitAngle = 1.38;
      } else if (isEvening) {
        _skyTopGoal.setHex(0x4a316d);
        _skyHorizonGoal.setHex(0xf58a6b);
        _skyBottomGoal.setHex(0x524159);
        _targetKeyColor.setHex(0xffb574);
        _targetHemiSky.setHex(0xf3b8c8);
        _targetWindowSky.setHex(0xfca5a5);
        keyIntensity = 0.84;
        hemiIntensity = 0.56;
        starTargetOpacity = 0.38;
        sunOrbitAngle = 2.65;
      } else {
        _skyTopGoal.setHex(0x090d24);
        _skyHorizonGoal.setHex(0x1f2752);
        _skyBottomGoal.setHex(0x161930);
        _targetKeyColor.setHex(0x9bb8ff);
        _targetHemiSky.setHex(0x475589);
        _targetWindowSky.setHex(0x28276e);
        keyIntensity = 0.24;
        hemiIntensity = 0.28;
        starTargetOpacity = 0.95;
        sunOrbitAngle = -1.2;
      }

      const lerpRate = Math.min(1, dt * 2.4);
      skyUniforms.uTopColor.value.lerp(_skyTopGoal, lerpRate);
      skyUniforms.uHorizonColor.value.lerp(_skyHorizonGoal, lerpRate);
      skyUniforms.uBottomColor.value.lerp(_skyBottomGoal, lerpRate);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_skyHorizonGoal, lerpRate);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(_skyHorizonGoal, lerpRate);
      }
      starMat.opacity = THREE.MathUtils.damp(starMat.opacity, starTargetOpacity, 2.5, dt);

      const sunTargetX = -10 + Math.cos(sunOrbitAngle) * 58;
      const sunTargetY = Math.sin(sunOrbitAngle) * 36;
      skySun.position.x = THREE.MathUtils.damp(skySun.position.x, sunTargetX, 2.2, dt);
      skySun.position.y = THREE.MathUtils.damp(skySun.position.y, sunTargetY, 2.2, dt);
      skySun.position.z = -46;
      skySun.visible = skySun.position.y > -3;

      const moonTargetY = isNight ? 26 : isEvening ? 9 : -12;
      skyMoon.position.set(10, THREE.MathUtils.damp(skyMoon.position.y, moonTargetY, 2.2, dt), -48);
      skyMoon.visible = skyMoon.position.y > -3;

      const bedDark = st.lightsOff || st.bedroomManualLightOff;
      if (st.lightsOff) {
        keyIntensity = Math.min(keyIntensity, 0.18);
        hemiIntensity = Math.min(hemiIntensity, 0.24);
      }

      handles.roomLights.key.color.lerp(_targetKeyColor, lerpRate);
      handles.roomLights.hemi.color.lerp(_targetHemiSky, lerpRate);
      handles.skyMat.color.lerp(_targetWindowSky, lerpRate);
      handles.roomLights.key.intensity = THREE.MathUtils.damp(handles.roomLights.key.intensity, keyIntensity, 4, dt);
      handles.roomLights.hemi.intensity = THREE.MathUtils.damp(handles.roomLights.hemi.intensity, hemiIntensity, 4, dt);

      const bedroomLampTarget = bedDark ? 0.08 : autoLampOn ? 1.45 : 0.72;
      const bedroomFairyTarget = st.pillowCaveOpen ? 1.25 : bedDark ? 0.2 : autoLampOn ? 0.85 : 0.45;
      handles.roomLights.lamp.intensity = THREE.MathUtils.damp(handles.roomLights.lamp.intensity, bedroomLampTarget, 5, dt);
      handles.roomLights.fairy.intensity = THREE.MathUtils.damp(handles.roomLights.fairy.intensity, bedroomFairyTarget, 5, dt);
      handles.bedroomSwitchKnob.rotation.z = THREE.MathUtils.damp(
        handles.bedroomSwitchKnob.rotation.z,
        bedDark ? -0.45 : 0.38,
        8,
        dt,
      );

      const houseLampTarget = autoLampOn ? (isNight ? 1.65 : 1.35) : 0.0;
      const bulbEmissiveTarget = autoLampOn ? 1.25 : 0.2;
      for (let i = 0; i < house.autoLamps.length; i++) {
        house.autoLamps[i].intensity = THREE.MathUtils.damp(house.autoLamps[i].intensity, houseLampTarget, 4, dt);
        house.lampBulbs[i].emissiveIntensity = THREE.MathUtils.damp(
          house.lampBulbs[i].emissiveIntensity,
          bulbEmissiveTarget,
          4,
          dt,
        );
      }

      // Garden String Lights (auto evening & night!) + Nighttime Fireflies
      const gardenLampTarget = autoLampOn ? (isNight ? 1.55 : 1.25) : 0;
      for (let i = 0; i < garden.gardenLampLights.length; i++) {
        garden.gardenLampLights[i].intensity = THREE.MathUtils.damp(
          garden.gardenLampLights[i].intensity,
          gardenLampTarget,
          4,
          dt,
        );
      }
      const gardenBulbEmissive = autoLampOn ? 1.35 : 0.1;
      for (let i = 0; i < garden.gardenBulbMats.length; i++) {
        garden.gardenBulbMats[i].emissiveIntensity = THREE.MathUtils.damp(
          garden.gardenBulbMats[i].emissiveIntensity,
          gardenBulbEmissive,
          4,
          dt,
        );
      }

      const fireflyTargetAlpha = isNight ? 1.0 : isEvening ? 0.42 : 0;
      fireflyGlobalAlpha = THREE.MathUtils.damp(fireflyGlobalAlpha, fireflyTargetAlpha, 2.8, dt);
      if (fireflyGlobalAlpha > 0.015) {
        for (let i = 0; i < garden.fireflies.length; i++) {
          const f = garden.fireflies[i];
          f.group.visible = true;
          const fx = THREE.MathUtils.clamp(
            f.base.x +
              Math.sin(elapsed * f.speedX + f.phase) * f.ampX +
              Math.cos(elapsed * f.speedX * 0.55 + f.phase * 1.7) * 0.65,
            -23.4,
            -6.6,
          );
          const fy = Math.max(
            0.42,
            f.base.y +
              Math.sin(elapsed * f.speedY + f.phase * 1.3) * f.ampY +
              Math.cos(elapsed * 0.45 + f.phase) * 0.25,
          );
          const fz = THREE.MathUtils.clamp(
            f.base.z +
              Math.cos(elapsed * f.speedZ + f.phase * 0.9) * f.ampZ +
              Math.sin(elapsed * f.speedZ * 0.6 + f.phase * 1.4) * 0.65,
            10.0,
            23.0,
          );
          f.group.position.set(fx, fy, fz);
          const twinkle = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(elapsed * f.twinkleSpeed + f.phase * 2.3));
          f.coreMat.opacity = fireflyGlobalAlpha * (0.45 + 0.55 * twinkle);
          f.haloMat.opacity = fireflyGlobalAlpha * twinkle * 0.95;
          const haloSize = 0.32 + twinkle * 0.34;
          f.halo.scale.set(haloSize, haloSize, 1);
        }
        for (let i = 0; i < garden.fireflySwarmLights.length; i++) {
          const fl = garden.fireflySwarmLights[i];
          const targetInt = fireflyGlobalAlpha * (0.55 + 0.2 * Math.sin(elapsed * 1.8 + i * 2.1));
          fl.intensity = THREE.MathUtils.damp(fl.intensity, targetInt, 3, dt);
          fl.position.x = (i === 0 ? -14.2 : -11.5) + Math.sin(elapsed * 0.35 + i * 2.4) * 2.4;
          fl.position.y = 1.35 + Math.sin(elapsed * 0.7 + i) * 0.45;
          fl.position.z = (i === 0 ? 14.8 : 18.8) + Math.cos(elapsed * 0.3 + i * 1.7) * 2.2;
        }
      } else {
        for (let i = 0; i < garden.fireflies.length; i++) {
          garden.fireflies[i].group.visible = false;
        }
        for (let i = 0; i < garden.fireflySwarmLights.length; i++) {
          garden.fireflySwarmLights[i].intensity = 0;
        }
      }

      // 5. Pillow Cave Animation + Fairy Lights
      handles.caveFairyLights.visible = st.pillowCaveOpen;
      handles.caveGlowLight.intensity = st.pillowCaveOpen ? 1.3 + Math.sin(elapsed * 3) * 0.2 : 0;
      for (let i = 0; i < handles.pillows.length; i++) {
        const p = handles.pillows[i];
        const goal = st.pillowCaveOpen ? p.cave : p.normal;
        p.mesh.position.x = THREE.MathUtils.damp(p.mesh.position.x, goal.pos.x, 6, dt);
        p.mesh.position.y = THREE.MathUtils.damp(p.mesh.position.y, goal.pos.y, 6, dt);
        p.mesh.position.z = THREE.MathUtils.damp(p.mesh.position.z, goal.pos.z, 6, dt);
        p.mesh.rotation.x = THREE.MathUtils.damp(p.mesh.rotation.x, goal.rot.x, 6, dt);
        p.mesh.rotation.y = THREE.MathUtils.damp(p.mesh.rotation.y, goal.rot.y, 6, dt);
        p.mesh.rotation.z = THREE.MathUtils.damp(p.mesh.rotation.z, goal.rot.z, 6, dt);
        p.mesh.scale.x = THREE.MathUtils.damp(p.mesh.scale.x, goal.scale.x, 6, dt);
        p.mesh.scale.y = THREE.MathUtils.damp(p.mesh.scale.y, goal.scale.y, 6, dt);
        p.mesh.scale.z = THREE.MathUtils.damp(p.mesh.scale.z, goal.scale.z, 6, dt);
      }

      // 6. Dream Visuals above Bed
      const sleeping = st.actionState === 'sleeping';
      handles.sleepBlanketBump.visible = sleeping;
      handles.dreamGroup.visible = sleeping;
      if (sleeping) {
        handles.dreamGroup.position.y = 1.88 + Math.sin(elapsed * 1.4) * 0.08;
        handles.dreamKoala.rotation.y = Math.sin(elapsed * 0.9) * 0.4;
        handles.dreamBananas.forEach((db, idx) => {
          const angle = elapsed * 0.9 + (idx / handles.dreamBananas.length) * Math.PI * 2;
          db.position.set(Math.cos(angle) * 0.65, Math.sin(elapsed * 1.6 + idx) * 0.14, Math.sin(angle) * 0.45);
          db.rotation.y = -angle;
          db.rotation.z = Math.sin(elapsed * 2 + idx) * 0.25;
        });
      }

      // 7. Window Sun ("Runde Banane am Himmel")
      const sunY = isNight ? 1.25 : isEvening ? 1.85 : isMorning ? 2.15 : 2.38;
      handles.sunMesh.position.y = THREE.MathUtils.damp(handles.sunMesh.position.y, sunY, 3, dt);
      handles.sunMesh.visible = !isNight;
      handles.sunMesh.scale.setScalar(1 + Math.sin(elapsed * 2.1) * 0.035);
      handles.sunMesh.scale.z = 0.35;

      // 8. Cardboard Box Hide & Joyful Jump-Out Arc
      if (st.inBox && !wasInBox) {
        wasInBox = true;
        boxHopTimer = 0.42;
        boxExitTimer = 0;
      } else if (!st.inBox && wasInBox) {
        wasInBox = false;
        boxExitTimer = 0.56;
        m.root.visible = true;
      }

      if (st.inBox) {
        if (boxHopTimer > 0) {
          boxHopTimer -= dt;
          const t = 1 - Math.max(0, boxHopTimer) / 0.42;
          m.root.visible = true;
          m.root.position.x = -8.5;
          m.root.position.z = THREE.MathUtils.lerp(0.52, 1.28, t);
          m.root.position.y = Math.sin(t * Math.PI) * 0.72 + t * 0.22;
        } else {
          m.root.visible = false;
          const wobbleCycle = elapsed % 2.6;
          if (wobbleCycle < 0.7) {
            house.cardboardBox.rotation.z = Math.sin(elapsed * 22) * 0.1;
            house.cardboardBox.rotation.x = Math.cos(elapsed * 18) * 0.07;
          } else {
            house.cardboardBox.rotation.z = THREE.MathUtils.damp(house.cardboardBox.rotation.z, 0, 10, dt);
            house.cardboardBox.rotation.x = THREE.MathUtils.damp(house.cardboardBox.rotation.x, 0, 10, dt);
          }
        }
      } else {
        house.cardboardBox.rotation.z = THREE.MathUtils.damp(house.cardboardBox.rotation.z, 0, 10, dt);
        house.cardboardBox.rotation.x = THREE.MathUtils.damp(house.cardboardBox.rotation.x, 0, 10, dt);
      }

      // 9. Keyboard WASD / Arrow Steering (Disabled while high in treehouse unless descended)
      let keyMoveX = 0;
      let keyMoveZ = 0;
      if (!st.inBox) {
        const fwdInput =
          (keysHeld.has('KeyW') || keysHeld.has('ArrowUp') ? 1 : 0) -
          (keysHeld.has('KeyS') || keysHeld.has('ArrowDown') ? 1 : 0);
        const sideInput =
          (keysHeld.has('KeyD') || keysHeld.has('ArrowRight') ? 1 : 0) -
          (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft') ? 1 : 0);
        if (fwdInput !== 0 || sideInput !== 0) {
          camera.getWorldDirection(_camFwd);
          _camFwd.y = 0;
          if (_camFwd.lengthSq() < 0.001) _camFwd.set(0, 0, -1);
          _camFwd.normalize();
          _camRight.set(-_camFwd.z, 0, _camFwd.x);
          keyMoveX = _camFwd.x * fwdInput + _camRight.x * sideInput;
          keyMoveZ = _camFwd.z * fwdInput + _camRight.z * sideInput;
          const len = Math.hypot(keyMoveX, keyMoveZ);
          if (len > 0.001) {
            keyMoveX /= len;
            keyMoveZ /= len;
          }
        }
      }

      const onTreehouseDeck =
        m.root.position.y > 2.75 && Math.hypot(m.root.position.x + 20.0, m.root.position.z - 17.5) < 3.6;

      const usingKeys = keyMoveX !== 0 || keyMoveZ !== 0;
      if (usingKeys) {
        walkQueueRef.current = null;
        if (!keyWasMoving) {
          keyWasMoving = true;
          if (onTreehouseDeck) {
            callbacksRef.current.onStartTreehouseRoam();
          } else {
            callbacksRef.current.onStartFloorWalk();
          }
        }
      } else if (keyWasMoving) {
        keyWasMoving = false;
        if (!onTreehouseDeck) {
          callbacksRef.current.onActionFinished('walking');
        }
      }

      // 10. Monita Movement, Climbing, Swinging, Treehouse & Garden Poses
      const walk = walkQueueRef.current;

      if (st.actionState !== 'swinging') {
        house.swingVinePivot.rotation.x = THREE.MathUtils.damp(house.swingVinePivot.rotation.x, 0, 6, dt);
        house.swingVinePivot.rotation.z = THREE.MathUtils.damp(house.swingVinePivot.rotation.z, 0, 6, dt);
        house.swingRopePivot.rotation.x = THREE.MathUtils.damp(house.swingRopePivot.rotation.x, 0, 6, dt);
        house.swingRopePivot.rotation.z = THREE.MathUtils.damp(house.swingRopePivot.rotation.z, 0, 6, dt);
      }

      // Hide nose butterfly unless chasing phase 2
      if (st.actionState !== 'chasing_butterflies') {
        garden.noseButterfly.group.visible = false;
      }

      if (boxExitTimer > 0) {
        boxExitTimer = Math.max(0, boxExitTimer - dt);
        const t = 1 - boxExitTimer / 0.56;
        m.root.visible = true;
        m.root.position.x = -8.5;
        m.root.position.z = THREE.MathUtils.lerp(1.25, 0.45, t);
        m.root.position.y = Math.sin(t * Math.PI) * 0.94 + (1 - t) * 0.34;
        m.root.rotation.y = dampAngle(m.root.rotation.y, Math.PI, 12, dt);
        m.bodyGroup.rotation.x = -0.1;
        m.leftArm.rotation.x = -2.45;
        m.rightArm.rotation.x = -2.45;
        m.leftArm.rotation.z = -0.4;
        m.rightArm.rotation.z = 0.4;
        m.leftLeg.rotation.x = Math.sin(t * Math.PI) * 0.45;
        m.rightLeg.rotation.x = -Math.sin(t * Math.PI) * 0.45;
      } else if (usingKeys) {
        m.root.visible = true;
        const hopY = spaceHopTimer > 0 ? Math.sin((spaceHopTimer / 0.35) * Math.PI) * 0.32 : 0;
        if (spaceHopTimer > 0) spaceHopTimer = Math.max(0, spaceHopTimer - dt);
        const baseDeckY = onTreehouseDeck ? 3.29 : 0;
        m.root.position.y = THREE.MathUtils.damp(m.root.position.y, baseDeckY + hopY, 10, dt);
        m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0, 8, dt);
        m.bodyGroup.rotation.z = THREE.MathUtils.damp(m.bodyGroup.rotation.z, 0, 8, dt);
        m.leftArm.rotation.z = THREE.MathUtils.damp(m.leftArm.rotation.z, 0, 8, dt);
        m.rightArm.rotation.z = THREE.MathUtils.damp(m.rightArm.rotation.z, 0, 8, dt);

        const stepDist = (onTreehouseDeck ? 2.15 : 2.75) * dt;
        const candX = m.root.position.x + keyMoveX * stepDist;
        const candZ = m.root.position.z + keyMoveZ * stepDist;
        const canMove = onTreehouseDeck ? isTreehouseWalkable : (x: number, z: number) => houseNavGrid.isPointWalkable(x, z);
        if (canMove(candX, candZ)) {
          m.root.position.x = candX;
          m.root.position.z = candZ;
        } else if (canMove(candX, m.root.position.z)) {
          m.root.position.x = candX;
        } else if (canMove(m.root.position.x, candZ)) {
          m.root.position.z = candZ;
        }

        const targetYaw = Math.atan2(keyMoveX, keyMoveZ);
        m.root.rotation.y = dampAngle(m.root.rotation.y, targetYaw, 12, dt);

        walkPhase += dt * 12;
        m.leftLeg.rotation.x = Math.sin(walkPhase) * 0.58;
        m.rightLeg.rotation.x = -Math.sin(walkPhase) * 0.58;
        m.leftArm.rotation.x = -Math.sin(walkPhase) * 0.48;
        m.rightArm.rotation.x = Math.sin(walkPhase) * 0.48;
        m.bodyGroup.position.y = Math.abs(Math.sin(walkPhase)) * 0.04;
        m.headGroup.rotation.x = 0;
        m.headGroup.rotation.y = 0;

        if (!cameraMoveRef.current.active && st.cameraPreset !== 'house') {
          _vecB.set(m.root.position.x - controls.target.x, 0, m.root.position.z - controls.target.z);
          const followRate = Math.min(1, dt * 4.0);
          controls.target.x += _vecB.x * followRate;
          controls.target.z += _vecB.z * followRate;
          camera.position.x += _vecB.x * followRate;
          camera.position.z += _vecB.z * followRate;
        }

        stepTimer += dt;
        if (stepTimer > 0.26) {
          stepTimer = 0;
          soundEngine.playStep();
        }
      } else if (walk && walk.active && !st.inBox) {
        m.root.visible = true;

        // Smoothly climb down from treehouse first if currently high up (unless staying on treehouse!)
        const stayingInTreehouse =
          (walk.onDeck || walk.id === 'treehouse_climb' || walk.id === 'treehouse_telescope') && m.root.position.y > 2.5;

        if (!stayingInTreehouse && m.root.position.y > 0.35) {
          const exitTargetX = m.root.position.x < -19.95 && Math.abs(m.root.position.z - 17.5) > 0.45 ? -19.95 : -19.55;
          const dxLad = exitTargetX - m.root.position.x;
          const dzLad = 17.5 - m.root.position.z;
          if (Math.hypot(dxLad, dzLad) > 0.2 && m.root.position.y > 3.15) {
            const step = Math.min(2.4 * dt, Math.hypot(dxLad, dzLad));
            const ang = Math.atan2(dxLad, dzLad);
            m.root.position.x += Math.sin(ang) * step;
            m.root.position.z += Math.cos(ang) * step;
            m.root.rotation.y = dampAngle(m.root.rotation.y, ang, 10, dt);
            walkPhase += dt * 11;
            m.leftLeg.rotation.x = Math.sin(walkPhase) * 0.55;
            m.rightLeg.rotation.x = -Math.sin(walkPhase) * 0.55;
            m.leftArm.rotation.x = -Math.sin(walkPhase) * 0.45;
            m.rightArm.rotation.x = Math.sin(walkPhase) * 0.45;
          } else {
            m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -19.55, 7, dt);
            m.root.position.z = THREE.MathUtils.damp(m.root.position.z, 17.5, 7, dt);
            m.root.position.y = Math.max(0, m.root.position.y - 2.3 * dt);
            m.root.rotation.y = dampAngle(m.root.rotation.y, -Math.PI / 2, 8, dt);
            const cp = elapsed * 10;
            m.leftArm.rotation.x = -2.1 + Math.sin(cp) * 0.6;
            m.rightArm.rotation.x = -2.1 - Math.sin(cp) * 0.6;
            m.leftLeg.rotation.x = -0.6 - Math.sin(cp) * 0.5;
            m.rightLeg.rotation.x = -0.6 + Math.sin(cp) * 0.5;
          }
          walk.needPathCompute = true;
        } else if (stayingInTreehouse && !walk.onDeck) {
          // Already up on the treehouse deck — go straight to lookout or telescope!
          walk.active = false;
          if (walk.id) callbacksRef.current.onArriveAtObject(walk.id);
        } else {
          if (walk.needPathCompute && !walk.onDeck) {
            walk.needPathCompute = false;
            walk.waypoints = houseNavGrid.findPath(m.root.position.x, m.root.position.z, walk.destX, walk.destZ);
            walk.waypointIdx = 0;
          }

          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, walk.onDeck ? 3.29 : 0, 10, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0, 8, dt);
          m.bodyGroup.rotation.z = THREE.MathUtils.damp(m.bodyGroup.rotation.z, 0, 8, dt);
          m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, 0, 8, dt);
          m.leftArm.rotation.z = THREE.MathUtils.damp(m.leftArm.rotation.z, 0, 8, dt);
          m.rightArm.rotation.z = THREE.MathUtils.damp(m.rightArm.rotation.z, 0, 8, dt);

          const wp = walk.waypoints[walk.waypointIdx];
          _vecA.set(wp[0] - m.root.position.x, 0, wp[1] - m.root.position.z);
          const dist = _vecA.length();

          if (dist > 0.1) {
            _vecA.normalize();
            const speed = walk.onDeck ? 2.1 : 2.7;
            m.root.position.x += _vecA.x * Math.min(speed * dt, dist);
            m.root.position.z += _vecA.z * Math.min(speed * dt, dist);

            const targetYaw = Math.atan2(_vecA.x, _vecA.z);
            m.root.rotation.y = dampAngle(m.root.rotation.y, targetYaw, 10, dt);

            walkPhase += dt * 11.5;
            m.leftLeg.rotation.x = Math.sin(walkPhase) * 0.58;
            m.rightLeg.rotation.x = -Math.sin(walkPhase) * 0.58;
            m.leftArm.rotation.x = -Math.sin(walkPhase) * 0.48;
            m.rightArm.rotation.x = Math.sin(walkPhase) * 0.48;
            m.bodyGroup.position.y = Math.abs(Math.sin(walkPhase)) * 0.04;
            m.headGroup.rotation.x = 0;
            m.headGroup.rotation.y = 0;
            m.headGroup.rotation.z = Math.sin(walkPhase * 0.5) * 0.04;

            if (!cameraMoveRef.current.active && st.cameraPreset !== 'house') {
              _vecB.set(m.root.position.x - controls.target.x, 0, m.root.position.z - controls.target.z);
              const followRate = Math.min(1, dt * 3.4);
              controls.target.x += _vecB.x * followRate;
              controls.target.z += _vecB.z * followRate;
              camera.position.x += _vecB.x * followRate;
              camera.position.z += _vecB.z * followRate;
            }

            stepTimer += dt;
            if (stepTimer > 0.27) {
              stepTimer = 0;
              soundEngine.playStep();
            }
          } else if (walk.waypointIdx < walk.waypoints.length - 1) {
            walk.waypointIdx += 1;
          } else {
            walk.active = false;
            if (walk.lookTarget) {
              _vecB.set(walk.lookTarget.x - m.root.position.x, 0, walk.lookTarget.z - m.root.position.z);
              if (_vecB.lengthSq() > 0.001) {
                m.root.rotation.y = Math.atan2(_vecB.x, _vecB.z);
              }
            }
            if (walk.id) {
              callbacksRef.current.onArriveAtObject(walk.id);
            } else if (!walk.onDeck) {
              callbacksRef.current.onActionFinished('walking');
            }
          }
        }
      } else if (!st.inBox) {
        m.root.visible = true;

        const isClimbing = st.actionState === 'climbing';
        if (isClimbing && !lastClimbState) climbClock = 0;
        lastClimbState = isClimbing;

        const isSwinging = st.actionState === 'swinging';
        if (isSwinging && !lastSwingState) swingClock = 0;
        lastSwingState = isSwinging;

        const isStumbled = st.actionState === 'stumbled';
        if (isStumbled && !lastStumbleState) stumbleClock = 0;
        lastStumbleState = isStumbled;

        const isChasing = st.actionState === 'chasing_butterflies';
        if (isChasing && !lastChaseState) chaseClock = 0;
        lastChaseState = isChasing;

        if (st.actionState === 'sleeping') {
          m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -2.2, 6, dt);
          m.root.position.z = THREE.MathUtils.damp(m.root.position.z, -2.18, 6, dt);
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0.52, 6, dt);
          m.root.rotation.y = dampAngle(m.root.rotation.y, 0, 6, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 1.38, 6, dt);
          m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, -0.1, 6, dt);
          m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, -0.4, 6, dt);
          m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -0.4, 6, dt);
          m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, 0, 6, dt);
          m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, 0, 6, dt);
        } else if (st.actionState === 'praying') {
          m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -2.25, 7, dt);
          m.root.position.z = THREE.MathUtils.damp(m.root.position.z, -0.44, 7, dt);
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0.04, 7, dt);
          m.root.rotation.y = dampAngle(m.root.rotation.y, Math.PI, 7, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0.16, 6, dt);
          m.bodyGroup.rotation.z = THREE.MathUtils.damp(m.bodyGroup.rotation.z, 0, 6, dt);
          m.bodyGroup.position.y = THREE.MathUtils.damp(
            m.bodyGroup.position.y,
            -0.22 + Math.sin(elapsed * 1.6) * 0.008,
            6,
            dt,
          );
          m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, 1.25, 7, dt);
          m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, 1.25, 7, dt);
          m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, -1.18, 7, dt);
          m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -1.18, 7, dt);
          m.leftArm.rotation.z = THREE.MathUtils.damp(m.leftArm.rotation.z, -0.36, 7, dt);
          m.rightArm.rotation.z = THREE.MathUtils.damp(m.rightArm.rotation.z, 0.36, 7, dt);
          m.headGroup.rotation.x = THREE.MathUtils.damp(
            m.headGroup.rotation.x,
            0.34 + Math.sin(elapsed * 1.4) * 0.02,
            6,
            dt,
          );
          m.headGroup.rotation.y = THREE.MathUtils.damp(m.headGroup.rotation.y, 0, 6, dt);
          m.headGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.025;
        } else if (st.actionState === 'pillow_cave') {
          m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -2.2, 6, dt);
          m.root.position.z = THREE.MathUtils.damp(m.root.position.z, -1.66, 6, dt);
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0.64, 6, dt);
          m.root.rotation.y = dampAngle(m.root.rotation.y, 0.35, 6, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0.08, 6, dt);
          m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, -0.16, 6, dt);
          m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, -1.25, 6, dt);
          m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, -1.25, 6, dt);
          m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, -0.35, 6, dt);
          m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -0.35, 6, dt);
          m.headGroup.rotation.x = Math.sin(elapsed * 2) * 0.06;
        } else if (st.actionState === 'sitting_chair' && st.activeChairId) {
          const seat = CHAIR_SEATS[st.activeChairId];
          m.root.position.x = THREE.MathUtils.damp(m.root.position.x, seat.x, 6, dt);
          m.root.position.z = THREE.MathUtils.damp(m.root.position.z, seat.z, 6, dt);
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0.56, 6, dt);
          m.root.rotation.y = dampAngle(m.root.rotation.y, seat.yaw, 7, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0.04, 6, dt);
          m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, -0.14, 6, dt);
          m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, -1.32, 7, dt);
          m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, -1.32, 7, dt);
          m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, -0.45 + Math.sin(elapsed * 2) * 0.05, 6, dt);
          m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -0.45 - Math.sin(elapsed * 2) * 0.05, 6, dt);
          m.headGroup.rotation.x = Math.sin(elapsed * 1.8) * 0.05;
        } else if (st.actionState === 'hammock_swing') {
          m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -14.7, 6, dt);
          m.root.position.z = THREE.MathUtils.damp(m.root.position.z, 19.6 + Math.sin(elapsed * 2.1) * 0.14, 7, dt);
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0.92, 6, dt);
          m.root.rotation.y = dampAngle(m.root.rotation.y, Math.PI / 2, 6, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 1.25, 6, dt);
          m.bodyGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.15;
          m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, -0.1, 6, dt);
          m.leftArm.rotation.x = -0.35;
          m.rightArm.rotation.x = -0.35;
          m.leftLeg.rotation.x = -0.2;
          m.rightLeg.rotation.x = -0.2;
          m.headGroup.rotation.x = -0.35;
        } else if (st.actionState === 'descending_treehouse') {
          if (m.root.position.y > 0.12) {
            const exitTargetX = m.root.position.x < -19.95 && Math.abs(m.root.position.z - 17.5) > 0.45 ? -19.95 : -19.55;
            const dxLad = exitTargetX - m.root.position.x;
            const dzLad = 17.5 - m.root.position.z;
            if (Math.hypot(dxLad, dzLad) > 0.18 && m.root.position.y > 3.15) {
              const step = Math.min(2.4 * dt, Math.hypot(dxLad, dzLad));
              const ang = Math.atan2(dxLad, dzLad);
              m.root.position.x += Math.sin(ang) * step;
              m.root.position.z += Math.cos(ang) * step;
              m.root.rotation.y = dampAngle(m.root.rotation.y, ang, 10, dt);
              walkPhase += dt * 11;
              m.leftLeg.rotation.x = Math.sin(walkPhase) * 0.55;
              m.rightLeg.rotation.x = -Math.sin(walkPhase) * 0.55;
              m.leftArm.rotation.x = -Math.sin(walkPhase) * 0.45;
              m.rightArm.rotation.x = Math.sin(walkPhase) * 0.45;
            } else {
              m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -19.55, 8, dt);
              m.root.position.z = THREE.MathUtils.damp(m.root.position.z, 17.5, 8, dt);
              m.root.position.y = Math.max(0, m.root.position.y - 2.15 * dt);
              m.root.rotation.y = dampAngle(m.root.rotation.y, -Math.PI / 2, 8, dt);
              const cp = elapsed * 10;
              m.leftArm.rotation.x = -2.15 + Math.sin(cp) * 0.65;
              m.rightArm.rotation.x = -2.15 - Math.sin(cp) * 0.65;
              m.leftLeg.rotation.x = -0.65 - Math.sin(cp) * 0.55;
              m.rightLeg.rotation.x = -0.65 + Math.sin(cp) * 0.55;
            }
          } else {
            m.root.position.set(-19.05, 0, 17.5);
            m.root.rotation.y = dampAngle(m.root.rotation.y, Math.PI / 2, 10, dt);
            callbacksRef.current.onActionFinished('descend_treehouse');
          }
        } else if (st.actionState === 'treehouse_lookout' || st.actionState === 'telescope_watching' || st.actionState === 'treehouse_roam') {
          // Climb smoothly up tree trunk to y = 3.29 if not yet on deck
          if (m.root.position.y < 3.18) {
            m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -19.55, 8, dt);
            m.root.position.z = THREE.MathUtils.damp(m.root.position.z, 17.5, 8, dt);
            m.root.position.y = Math.min(3.29, m.root.position.y + 1.85 * dt);
            m.root.rotation.y = dampAngle(m.root.rotation.y, -Math.PI / 2, 8, dt);
            const cp = elapsed * 10;
            m.leftArm.rotation.x = -2.15 + Math.sin(cp) * 0.65;
            m.rightArm.rotation.x = -2.15 - Math.sin(cp) * 0.65;
            m.leftLeg.rotation.x = -0.65 - Math.sin(cp) * 0.55;
            m.rightLeg.rotation.x = -0.65 + Math.sin(cp) * 0.55;
          } else if (st.actionState === 'telescope_watching') {
            m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -19.42, 6, dt);
            m.root.position.z = THREE.MathUtils.damp(m.root.position.z, 16.72, 6, dt);
            m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 3.29, 8, dt);
            m.root.rotation.y = dampAngle(m.root.rotation.y, Math.PI * 0.72, 6, dt);
            m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0.22, 6, dt);
            m.leftLeg.rotation.x = 0;
            m.rightLeg.rotation.x = 0;
            m.leftArm.rotation.x = -1.35;
            m.rightArm.rotation.x = -1.35;
            m.headGroup.rotation.x = -0.18;
          } else if (st.actionState === 'treehouse_roam') {
            const hopY = spaceHopTimer > 0 ? Math.sin((spaceHopTimer / 0.35) * Math.PI) * 0.32 : 0;
            if (spaceHopTimer > 0) spaceHopTimer = Math.max(0, spaceHopTimer - dt);
            m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 3.29 + hopY, 10, dt);
            m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0, 8, dt);
            m.bodyGroup.rotation.z = THREE.MathUtils.damp(m.bodyGroup.rotation.z, 0, 8, dt);
            m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, Math.sin(elapsed * 2.2) * 0.012, 8, dt);
            m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, 0, 8, dt);
            m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, 0, 8, dt);
            m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, Math.sin(elapsed * 1.6) * 0.05, 8, dt);
            m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -Math.sin(elapsed * 1.6) * 0.05, 8, dt);
            m.leftArm.rotation.z = THREE.MathUtils.damp(m.leftArm.rotation.z, 0, 8, dt);
            m.rightArm.rotation.z = THREE.MathUtils.damp(m.rightArm.rotation.z, 0, 8, dt);
            m.headGroup.rotation.x = THREE.MathUtils.damp(m.headGroup.rotation.x, isNight ? -0.32 : 0, 6, dt);
            m.headGroup.rotation.z = Math.sin(elapsed * 1.3) * 0.04;
          } else {
            // Proud lookout on the free treehouse platform!
            m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -19.05, 6, dt);
            m.root.position.z = THREE.MathUtils.damp(m.root.position.z, 17.65, 6, dt);
            m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 3.29, 8, dt);
            m.root.rotation.y = dampAngle(m.root.rotation.y, Math.PI * 0.38, 6, dt);
            m.bodyGroup.rotation.x = 0;
            m.leftLeg.rotation.x = 0;
            m.rightLeg.rotation.x = 0;
            m.rightArm.rotation.x = -2.05;
            m.rightArm.rotation.z = -0.25;
            m.leftArm.rotation.x = 0.1;
            m.headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.35;
            m.headGroup.rotation.x = -0.08;
          }
        } else if (st.actionState === 'couch_jumping') {
          m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -18.08, 6, dt);
          m.root.position.z = THREE.MathUtils.damp(m.root.position.z, 6.3, 6, dt);
          m.root.rotation.y = dampAngle(m.root.rotation.y, Math.PI / 2, 7, dt);
          const bounce = Math.abs(Math.sin(elapsed * 6.8));
          m.root.position.y = 0.5 + bounce * 0.46;
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, -0.05, 8, dt);
          m.bodyGroup.position.y = 0;
          m.leftArm.rotation.x = -2.4 + Math.sin(elapsed * 12) * 0.35;
          m.rightArm.rotation.x = -2.4 - Math.sin(elapsed * 12) * 0.35;
          m.leftArm.rotation.z = -0.35;
          m.rightArm.rotation.z = 0.35;
          m.leftLeg.rotation.x = Math.sin(elapsed * 6.8) * 0.35;
          m.rightLeg.rotation.x = -Math.sin(elapsed * 6.8) * 0.35;
          m.headGroup.rotation.z = Math.sin(elapsed * 6.8) * 0.1;
        } else if (isClimbing && st.activeClimbId) {
          climbClock += dt;
          const c = CLIMB_SPOTS[st.activeClimbId];
          const durUp = Math.max(1.4, c.maxY * 1.15);
          const durHold = 1.1;
          const totalDur = durUp * 2 + durHold;
          if (climbClock >= totalDur) {
            m.root.position.set(c.baseX, 0, c.baseZ);
            m.bodyGroup.rotation.z = 0;
            callbacksRef.current.onActionFinished('climbing');
          } else {
            let heightFrac = 0;
            let atTop = false;
            if (climbClock < durUp) {
              heightFrac = climbClock / durUp;
            } else if (climbClock < durUp + durHold) {
              heightFrac = 1;
              atTop = true;
            } else {
              heightFrac = Math.max(0, 1 - (climbClock - durUp - durHold) / durUp);
            }
            m.root.position.x = THREE.MathUtils.damp(m.root.position.x, c.poleX, 8, dt);
            m.root.position.z = THREE.MathUtils.damp(m.root.position.z, c.poleZ, 8, dt);
            m.root.position.y = THREE.MathUtils.damp(m.root.position.y, heightFrac * c.maxY, 8, dt);
            m.root.rotation.y = dampAngle(m.root.rotation.y, c.yaw, 8, dt);

            if (atTop) {
              m.leftArm.rotation.x = -2.1;
              m.rightArm.rotation.x = -2.4;
              m.rightArm.rotation.z = 0.4 + Math.sin(elapsed * 9) * 0.28;
              m.leftLeg.rotation.x = -0.55;
              m.rightLeg.rotation.x = -0.55;
              m.bodyGroup.rotation.z = Math.sin(elapsed * 3) * 0.06;
            } else {
              const cp = climbClock * 9.5;
              m.leftArm.rotation.x = -2.15 + Math.sin(cp) * 0.65;
              m.rightArm.rotation.x = -2.15 - Math.sin(cp) * 0.65;
              m.leftArm.rotation.z = -0.15;
              m.rightArm.rotation.z = 0.15;
              m.leftLeg.rotation.x = -0.65 - Math.sin(cp) * 0.55;
              m.rightLeg.rotation.x = -0.65 + Math.sin(cp) * 0.55;
              m.bodyGroup.rotation.z = Math.sin(cp) * 0.08;
            }
          }
        } else if (isSwinging && st.activeSwingId) {
          swingClock += dt;
          const sw = SWING_SPOTS[st.activeSwingId];
          const pivot = st.activeSwingId === 'living_vine' ? house.swingVinePivot : house.swingRopePivot;

          if (swingClock >= 4.8) {
            pivot.rotation.x = 0;
            pivot.rotation.z = 0;
            m.root.position.set(sw.baseX, 0, sw.baseZ);
            m.bodyGroup.rotation.x = 0;
            m.bodyGroup.rotation.z = 0;
            callbacksRef.current.onActionFinished('swinging');
          } else {
            const env =
              Math.sin(Math.min(1, swingClock / 0.6) * (Math.PI / 2)) *
              Math.sin(Math.min(1, (4.8 - swingClock) / 0.6) * (Math.PI / 2));
            const angle = Math.sin(swingClock * 3.8) * 0.62 * env;

            let gripX = sw.pivotX;
            let gripY = sw.pivotY - sw.length;
            let gripZ = sw.pivotZ;
            if (sw.axis === 'x') {
              pivot.rotation.x = angle;
              gripY = sw.pivotY - Math.cos(angle) * sw.length;
              gripZ = sw.pivotZ + Math.sin(angle) * sw.length;
            } else {
              pivot.rotation.z = angle;
              gripY = sw.pivotY - Math.cos(angle) * sw.length;
              gripX = sw.pivotX - Math.sin(angle) * sw.length;
            }

            m.root.position.set(gripX, gripY - 0.85, gripZ);
            m.root.rotation.y = dampAngle(m.root.rotation.y, sw.yaw, 8, dt);
            m.bodyGroup.rotation.x = Math.cos(swingClock * 3.8) * 0.18 * env;
            m.leftArm.rotation.x = -2.85;
            m.rightArm.rotation.x = -2.85;
            m.leftArm.rotation.z = -0.15;
            m.rightArm.rotation.z = 0.15;
            m.leftLeg.rotation.x = -0.45 + Math.sin(swingClock * 3.8) * 0.42;
            m.rightLeg.rotation.x = -0.45 + Math.sin(swingClock * 3.8) * 0.42;
            m.headGroup.rotation.x = -0.12;
          }
        } else if (isChasing) {
          chaseClock += dt;
          if (chaseClock < 2.2) {
            // Hopping curiously after butterflies!
            m.root.position.y = Math.abs(Math.sin(chaseClock * 7.5)) * 0.24;
            m.bodyGroup.rotation.x = 0.12;
            m.leftArm.rotation.x = -1.8 + Math.sin(chaseClock * 10) * 0.35;
            m.rightArm.rotation.x = -1.8 - Math.sin(chaseClock * 10) * 0.35;
            m.headGroup.rotation.x = -0.15;
            garden.noseButterfly.group.visible = false;
          } else {
            // Freeze super still as a butterfly lands delicately on her nose!
            m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 10, dt);
            m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0, 8, dt);
            m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, -0.35, 8, dt);
            m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -0.35, 8, dt);
            m.headGroup.rotation.x = THREE.MathUtils.damp(m.headGroup.rotation.x, 0.12, 8, dt);

            _noseWorld.set(0, -0.015, 0.24);
            m.headGroup.localToWorld(_noseWorld);
            const glide = Math.min(1, (chaseClock - 2.2) / 0.7);
            garden.noseButterfly.group.visible = true;
            garden.noseButterfly.group.position.set(
              _noseWorld.x,
              _noseWorld.y + (1 - glide) * 0.45,
              _noseWorld.z + (1 - glide) * 0.35,
            );
            garden.noseButterfly.group.rotation.y = m.root.rotation.y + Math.PI;
            const nFlap = Math.sin(elapsed * 10) * 0.45;
            garden.noseButterfly.leftWing.rotation.y = nFlap;
            garden.noseButterfly.rightWing.rotation.y = -nFlap;
          }
        } else if (st.actionState === 'picking_flowers') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0.42, 6, dt);
          m.bodyGroup.position.y = -0.06;
          m.leftArm.rotation.x = -1.2 + Math.sin(elapsed * 7) * 0.28;
          m.rightArm.rotation.x = -1.2 - Math.sin(elapsed * 7) * 0.28;
          m.headGroup.rotation.x = 0.25;
        } else if (st.actionState === 'watering_plant') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0.12, 6, dt);
          m.leftArm.rotation.x = -1.15;
          m.rightArm.rotation.x = -1.25 + Math.sin(elapsed * 4) * 0.12;
          m.headGroup.rotation.x = 0.18;
        } else if (st.actionState === 'stargazing') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, -0.08, 6, dt);
          m.headGroup.rotation.x = THREE.MathUtils.damp(m.headGroup.rotation.x, -0.45, 5, dt);
          m.headGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.08;
        } else if (st.actionState === 'reaching_sun') {
          const jump = Math.abs(Math.sin(elapsed * 4.5)) * 0.28;
          m.root.position.y = jump;
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, -0.06, 6, dt);
          m.bodyGroup.position.y = 0;
          m.headGroup.rotation.x = -0.38;
          m.leftArm.rotation.x = -2.6 + Math.sin(elapsed * 9) * 0.25;
          m.rightArm.rotation.x = -2.6 - Math.sin(elapsed * 9) * 0.25;
          m.leftLeg.rotation.x = Math.sin(elapsed * 4.5) * 0.25;
          m.rightLeg.rotation.x = -Math.sin(elapsed * 4.5) * 0.25;
        } else if (st.actionState === 'brushing_teeth') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.bodyGroup.position.y = Math.sin(elapsed * 4) * 0.015;
          m.rightArm.rotation.x = -1.7 + Math.sin(elapsed * 14) * 0.2;
          m.rightArm.rotation.z = -0.35;
          m.leftArm.rotation.x = -0.25;
          m.headGroup.rotation.z = Math.sin(elapsed * 7) * 0.06;
        } else if (st.actionState === 'brushing_hair') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.bodyGroup.position.y = Math.sin(elapsed * 3) * 0.015;
          m.rightArm.rotation.x = -2.35 + Math.sin(elapsed * 8) * 0.35;
          m.rightArm.rotation.z = -0.18 + Math.cos(elapsed * 8) * 0.14;
          m.leftArm.rotation.x = -0.3;
          m.headGroup.rotation.z = Math.sin(elapsed * 4) * 0.1;
          m.headGroup.rotation.y = Math.sin(elapsed * 2.5) * 0.14;
        } else if (st.actionState === 'washing_dishes') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.bodyGroup.position.y = Math.abs(Math.sin(elapsed * 6)) * 0.02;
          m.leftArm.rotation.x = -1.15 + Math.sin(elapsed * 10) * 0.15;
          m.rightArm.rotation.x = -1.15 - Math.sin(elapsed * 10) * 0.22;
          m.rightArm.rotation.z = Math.sin(elapsed * 10) * 0.16;
          m.headGroup.rotation.x = 0.2;
        } else if (st.actionState === 'setting_table') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.leftArm.rotation.x = -0.9 + Math.sin(elapsed * 7) * 0.25;
          m.rightArm.rotation.x = -0.9 - Math.sin(elapsed * 7) * 0.25;
          m.headGroup.rotation.x = 0.14;
        } else if (st.actionState === 'playing_toy') {
          m.root.position.y = Math.abs(Math.sin(elapsed * 5.2)) * 0.14;
          m.bodyGroup.rotation.x = 0.26;
          m.leftArm.rotation.x = -1.1 + Math.sin(elapsed * 9) * 0.35;
          m.rightArm.rotation.x = -1.1 - Math.sin(elapsed * 9) * 0.35;
          m.headGroup.rotation.x = 0.22;
        } else if (st.actionState === 'happy_jump' || st.actionState === 'eating_good') {
          const hop =
            st.actionState === 'happy_jump'
              ? Math.abs(Math.sin(elapsed * 7.5)) * 0.34
              : Math.abs(Math.sin(elapsed * 5.5)) * 0.14;
          m.root.position.y = hop;
          m.bodyGroup.rotation.x = 0;
          m.bodyGroup.position.y = 0;
          m.leftArm.rotation.x = -2.1 + Math.sin(elapsed * 10) * 0.3;
          m.rightArm.rotation.x = -2.1 - Math.sin(elapsed * 10) * 0.3;
          m.leftArm.rotation.z = -0.25;
          m.rightArm.rotation.z = 0.25;
          m.headGroup.rotation.z = Math.sin(elapsed * 7) * 0.1;
        } else if (st.actionState === 'eating_bad') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0.08, 6, dt);
          m.headGroup.rotation.y = Math.sin(elapsed * 10) * 0.24;
          m.headGroup.rotation.z = Math.sin(elapsed * 6) * 0.1;
          m.leftArm.rotation.x = -0.6;
          m.rightArm.rotation.x = -0.6;
        } else if (st.actionState === 'yawning') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, -0.05, 6, dt);
          m.headGroup.rotation.x = -0.24;
          m.rightArm.rotation.x = -1.55;
          m.rightArm.rotation.z = -0.25;
          m.leftArm.rotation.x = 0.05;
        } else if (st.actionState === 'waving') {
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          const camYaw = Math.atan2(camera.position.x - m.root.position.x, camera.position.z - m.root.position.z);
          m.root.rotation.y = dampAngle(m.root.rotation.y, camYaw, 6, dt);
          m.rightArm.rotation.x = -2.35;
          m.rightArm.rotation.z = 0.35 + Math.sin(elapsed * 10) * 0.38;
          m.leftArm.rotation.x = -0.1;
          m.headGroup.rotation.z = Math.sin(elapsed * 4) * 0.09;
        } else if (isStumbled) {
          stumbleClock += dt;
          if (stumbleClock < 1.7) {
            m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0.02, 10, dt);
            m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, -0.2, 10, dt);
            m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, -0.28, 10, dt);
            m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, -1.25, 10, dt);
            m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, -1.1, 10, dt);
            m.leftArm.rotation.x = 0.35;
            m.rightArm.rotation.x = 0.35;
            m.leftArm.rotation.z = -0.45;
            m.rightArm.rotation.z = 0.45;
          } else {
            m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 7, dt);
            m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, 0, 7, dt);
            m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0, 7, dt);
            m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, 0, 7, dt);
            m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, 0, 7, dt);
            m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, -0.2, 7, dt);
            m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -0.2, 7, dt);
            m.leftArm.rotation.z = THREE.MathUtils.damp(m.leftArm.rotation.z, -0.18, 7, dt);
            m.rightArm.rotation.z = THREE.MathUtils.damp(m.rightArm.rotation.z, 0.18, 7, dt);
          }
          m.headGroup.rotation.y = Math.sin(elapsed * 5.2) * 0.45;
          m.headGroup.rotation.z = Math.cos(elapsed * 4.0) * 0.08;
        } else {
          // Gentle cozy idle breathing (if outdoors in garden at night, looks softly up at stars!)
          const hopY = spaceHopTimer > 0 ? Math.sin((spaceHopTimer / 0.35) * Math.PI) * 0.34 : 0;
          if (spaceHopTimer > 0) spaceHopTimer = Math.max(0, spaceHopTimer - dt);
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, hopY, 10, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0, 8, dt);
          m.bodyGroup.rotation.z = THREE.MathUtils.damp(m.bodyGroup.rotation.z, 0, 8, dt);
          m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, Math.sin(elapsed * 2.2) * 0.012, 8, dt);
          m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, 0, 8, dt);
          m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, 0, 8, dt);
          m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, Math.sin(elapsed * 1.6) * 0.05, 8, dt);
          m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -Math.sin(elapsed * 1.6) * 0.05, 8, dt);
          m.leftArm.rotation.z = THREE.MathUtils.damp(m.leftArm.rotation.z, 0, 8, dt);
          m.rightArm.rotation.z = THREE.MathUtils.damp(m.rightArm.rotation.z, 0, 8, dt);

          const inGardenAtNight = isNight && m.root.position.z > 9.5;
          const lookUp = inGardenAtNight
            ? -0.38
            : st.actionState === 'admiring' || st.actionState === 'reading_book'
            ? -0.22
            : 0;
          m.headGroup.rotation.x = THREE.MathUtils.damp(m.headGroup.rotation.x, lookUp, 6, dt);
          m.headGroup.rotation.z = Math.sin(elapsed * 1.3) * 0.04;

          if (st.mood === 'hungry') {
            const fridgeYaw = Math.atan2(-13.55 - m.root.position.x, -4.18 - m.root.position.z);
            let relYaw = fridgeYaw - m.root.rotation.y;
            while (relYaw > Math.PI) relYaw -= Math.PI * 2;
            while (relYaw < -Math.PI) relYaw += Math.PI * 2;
            const clampedYaw = THREE.MathUtils.clamp(relYaw, -1.05, 1.05);
            m.headGroup.rotation.y = THREE.MathUtils.damp(
              m.headGroup.rotation.y,
              Math.sin(elapsed * 1.3) > -0.35 ? clampedYaw : 0,
              5,
              dt,
            );
          } else if (exprTimer > 0) {
            m.headGroup.rotation.z = Math.sin(elapsed * 6) * 0.14;
            m.headGroup.rotation.y = THREE.MathUtils.damp(m.headGroup.rotation.y, 0, 5, dt);
          } else {
            m.headGroup.rotation.y = THREE.MathUtils.damp(m.headGroup.rotation.y, 0, 5, dt);
          }
        }
      }

      // Expressive Facial Expressions
      const isYawn = st.actionState === 'yawning';
      const isBadFood = st.actionState === 'eating_bad';
      const isEating = st.actionState === 'eating_good' || isBadFood;
      const isSurprised = st.actionState === 'stumbled' || st.actionState === 'brushing_teeth';

      if (isYawn) {
        m.mouthHappy.visible = false;
        m.mouthOpen.visible = true;
        m.mouthOpen.scale.set(1.15, 1.45 + Math.sin(elapsed * 3) * 0.25, 0.5);
      } else if (isEating) {
        const chew = Math.sin(elapsed * 14) > 0;
        m.mouthOpen.visible = chew || isBadFood;
        m.mouthHappy.visible = !isBadFood && !chew;
        m.mouthOpen.scale.set(isBadFood ? 0.65 : 0.9, isBadFood ? 0.55 : 0.95, 0.5);
      } else if (isSurprised || (exprTimer > 0 && exprMode === 2)) {
        m.mouthHappy.visible = false;
        m.mouthOpen.visible = true;
        m.mouthOpen.scale.set(0.9, 1.05, 0.5);
      } else {
        m.mouthHappy.visible = true;
        m.mouthOpen.visible = false;
        const smileScale =
          exprTimer > 0 ||
          st.actionState === 'happy_jump' ||
          st.actionState === 'couch_jumping' ||
          st.actionState === 'swinging' ||
          st.actionState === 'chasing_butterflies'
            ? 1.32
            : 1.0;
        m.mouthHappy.scale.set(smileScale, smileScale, 1);
      }

      const browLift = st.actionState === 'stumbled' || (exprTimer > 0 && exprMode !== 3) ? 0.018 : 0;
      m.leftBrow.position.y = THREE.MathUtils.damp(m.leftBrow.position.y, 0.068 + browLift, 8, dt);
      m.rightBrow.position.y = THREE.MathUtils.damp(m.rightBrow.position.y, 0.068 + browLift, 8, dt);
      const browTilt = isBadFood ? 0.25 : -0.14;
      m.leftBrow.rotation.z = THREE.MathUtils.damp(m.leftBrow.rotation.z, Math.PI / 2 + browTilt, 8, dt);
      m.rightBrow.rotation.z = THREE.MathUtils.damp(m.rightBrow.rotation.z, Math.PI / 2 - browTilt, 8, dt);

      const tailSpeed =
        st.actionState === 'happy_jump' || st.actionState === 'couch_jumping' || st.actionState === 'swinging'
          ? 6.5
          : st.actionState === 'praying'
          ? 1.1
          : 2.8;
      m.tailSegments.forEach((seg, idx) => {
        seg.rotation.z = Math.sin(elapsed * tailSpeed - idx * 0.6) * (st.actionState === 'praying' ? 0.08 : 0.2);
      });

      blinkTimer -= dt;
      if (st.actionState === 'sleeping' || st.actionState === 'praying') {
        m.eyelids.forEach((e) => (e.scale.y = 1));
      } else if (isYawn || isBadFood) {
        m.eyelids.forEach((e) => (e.scale.y = 0.58));
      } else if (exprTimer > 0 && exprMode === 1) {
        m.eyelids[0].scale.y = 0.95;
        m.eyelids[1].scale.y = 0.05;
      } else if (exprTimer > 0 && exprMode === 3) {
        m.eyelids[0].scale.y = 0.55;
        m.eyelids[1].scale.y = 0.55;
      } else if (blinkTimer < 0) {
        if (blinkTimer < -0.14) {
          blinkTimer = 2.4 + Math.random() * 2.4;
          m.eyelids.forEach((e) => (e.scale.y = 0.05));
        } else {
          m.eyelids.forEach((e) => (e.scale.y = 0.95));
        }
      } else {
        m.eyelids.forEach((e) => (e.scale.y = 0.05));
      }

      if (st.actionState === 'listening_koala') {
        handles.koalaPlush.rotation.z = Math.sin(elapsed * 4.5) * 0.08;
      } else {
        handles.koalaPlush.rotation.z = THREE.MathUtils.damp(handles.koalaPlush.rotation.z, 0, 6, dt);
      }

      // 11. 3D Fireworks Trigger & Update
      if (handledFw < fireworkRequestRef.current) {
        handledFw = fireworkRequestRef.current;
        spawnFireworkBurst();
      }
      if (fwParticles.length > 0) {
        for (let i = fwParticles.length - 1; i >= 0; i--) {
          const p = fwParticles[i];
          p.life -= dt;
          p.vel.y -= 2.6 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += dt * 5;
          p.mesh.rotation.y += dt * 4;
          p.mesh.scale.setScalar(Math.max(0.01, p.life / 1.6));
          if (p.life <= 0) {
            handles.fireworkGroup.remove(p.mesh);
            fwParticles.splice(i, 1);
          }
        }
        if (fwParticles.length === 0) {
          handles.fireworkGroup.visible = false;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envTex.dispose();
      skyDomeGeo.dispose();
      skyDomeMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      skySunGeo.dispose();
      skySunMat.dispose();
      skyMoonGeo.dispose();
      skyMoonMat.dispose();
      walkRingGeo.dispose();
      walkRingMat.dispose();
      fwGeo.dispose();
      fwMats.forEach((mat) => mat.dispose());
      handles.disposables.geometries.forEach((g) => g.dispose());
      handles.disposables.materials.forEach((mat) => mat.dispose());
      handles.disposables.textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full select-none" />;
}
