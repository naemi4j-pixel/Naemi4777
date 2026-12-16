import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildMonitasRoom, RoomHandles } from '../three/models';
import { InteractiveId, MonitaAction } from '../types/game';
import { soundEngine } from '../utils/sound';

interface RoomViewportProps {
  pendingCommand: { id: InteractiveId; seq: number } | null;
  lightsOff: boolean;
  pillowCaveOpen: boolean;
  flowerCrownOn: boolean;
  laptopOpen: boolean;
  actionState: MonitaAction;
  fireworkSeq: number;
  cameraPreset: 'overview' | 'desk' | 'bed' | 'window';
  cameraPresetSeq: number;
  onArriveAtObject: (id: InteractiveId) => void;
  onHoverChange: (id: InteractiveId | null) => void;
}

const TARGET_SPOTS: Record<InteractiveId, { pos: [number, number, number]; lookAt: [number, number, number] }> = {
  bed: { pos: [-1.15, 0, -1.75], lookAt: [-2.25, 0.5, -2.05] },
  pillows: { pos: [-1.15, 0, -1.85], lookAt: [-2.2, 0.7, -2.1] },
  koala: { pos: [-1.15, 0, -2.3], lookAt: [-2.72, 0.75, -2.32] },
  diary: { pos: [2.72, 0, -1.45], lookAt: [2.78, 0.85, -2.02] },
  laptop: { pos: [2.05, 0, -1.48], lookAt: [2.14, 0.9, -2.23] },
  window: { pos: [0.4, 0, -2.55], lookAt: [0.4, 2.2, -3.5] },
  poster_koala: { pos: [-1.05, 0, -2.55], lookAt: [-1.05, 2.1, -3.5] },
  poster_tree: { pos: [1.55, 0, -2.55], lookAt: [1.85, 2.1, -3.5] },
  bananas: { pos: [-2.75, 0, 0.95], lookAt: [-3.55, 1.0, 0.95] },
  flowers: { pos: [2.55, 0, 1.05], lookAt: [3.25, 0.65, 1.05] },
};

const CAMERA_PRESETS: Record<
  'overview' | 'desk' | 'bed' | 'window',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [0.25, 3.05, 5.45], target: [0, 1.05, -1.1] },
  desk: { pos: [1.35, 2.15, 0.85], target: [2.45, 0.95, -2.05] },
  bed: { pos: [0.35, 2.15, 0.65], target: [-2.2, 0.85, -2.0] },
  window: { pos: [0.4, 2.05, 0.45], target: [0.4, 1.85, -3.2] },
};

// Reusable scratch math objects (zero GC inside animation loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

interface FireworkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export default function RoomViewport({
  pendingCommand,
  lightsOff,
  pillowCaveOpen,
  flowerCrownOn,
  laptopOpen,
  actionState,
  fireworkSeq,
  cameraPreset,
  cameraPresetSeq,
  onArriveAtObject,
  onHoverChange,
}: RoomViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  // Synced refs so WebGL lifecycle never restarts on React state updates
  const stateRef = useRef({
    lightsOff,
    pillowCaveOpen,
    flowerCrownOn,
    laptopOpen,
    actionState,
  });
  stateRef.current = {
    lightsOff,
    pillowCaveOpen,
    flowerCrownOn,
    laptopOpen,
    actionState,
  };

  const callbacksRef = useRef({
    onArriveAtObject,
    onHoverChange,
  });
  callbacksRef.current = {
    onArriveAtObject,
    onHoverChange,
  };

  const walkQueueRef = useRef<{
    id: InteractiveId;
    targetPos: THREE.Vector3;
    lookTarget: THREE.Vector3;
    active: boolean;
  } | null>(null);

  const cameraMoveRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.overview.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.overview.target),
  });

  const fireworkRequestRef = useRef(0);
  const lastCommandSeqRef = useRef(0);
  const lastCamSeqRef = useRef(0);
  const lastFireworkSeqRef = useRef(0);

  if (pendingCommand && pendingCommand.seq !== lastCommandSeqRef.current) {
    lastCommandSeqRef.current = pendingCommand.seq;
    const spot = TARGET_SPOTS[pendingCommand.id];
    walkQueueRef.current = {
      id: pendingCommand.id,
      targetPos: new THREE.Vector3(...spot.pos),
      lookTarget: new THREE.Vector3(...spot.lookAt),
      active: true,
    };
  }

  if (cameraPresetSeq !== lastCamSeqRef.current) {
    lastCamSeqRef.current = cameraPresetSeq;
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
    scene.background = new THREE.Color(0x2a1f28);
    scene.fog = new THREE.FogExp2(0x2a1f28, 0.032);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const handles: RoomHandles = buildMonitasRoom(
      scene,
      renderer.capabilities.getMaxAnisotropy(),
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.minDistance = 2.0;
    controls.maxDistance = 8.2;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minAzimuthAngle = -Math.PI * 0.42;
    controls.maxAzimuthAngle = Math.PI * 0.42;
    controls.update();

    controls.addEventListener('start', () => {
      cameraMoveRef.current.active = false;
    });

    // Raycaster strictly limited to layer 1 simplified hitboxes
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
      const hits = raycaster.intersectObjects(handles.hitboxes, false);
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
      if (dx * dx + dy * dy > 36) return; // Was dragging OrbitControls

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(handles.hitboxes, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.interactiveId as InteractiveId;
        soundEngine.playClick();
        const spot = TARGET_SPOTS[id];
        walkQueueRef.current = {
          id,
          targetPos: new THREE.Vector3(...spot.pos),
          lookTarget: new THREE.Vector3(...spot.lookAt),
          active: true,
        };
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
    const fwMats = fwColors.map(
      (c) =>
        new THREE.MeshBasicMaterial({
          color: c,
        }),
    );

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
    let stepTimer = 0;
    let walkPhase = 0;
    let blinkTimer = 2.5;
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

      // 1. Camera Preset Smooth Interpolation
      if (cameraMoveRef.current.active) {
        _camGoalPos.copy(cameraMoveRef.current.pos);
        _camGoalTarget.copy(cameraMoveRef.current.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 4.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 4.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 4.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 4.5, dt);
        if (camera.position.distanceTo(_camGoalPos) < 0.03) {
          cameraMoveRef.current.active = false;
        }
      }
      controls.update();

      // 2. Flower Crown Visibility
      handles.monita.flowerCrown.visible = st.flowerCrownOn;
      handles.flowerPropOnTable.visible = !st.flowerCrownOn;

      // 3. Laptop Lid & Screen Glow
      const targetLidRot = st.laptopOpen ? -0.18 : 0.42;
      handles.laptopLid.rotation.x = THREE.MathUtils.damp(
        handles.laptopLid.rotation.x,
        targetLidRot,
        7,
        dt,
      );
      handles.laptopScreenMat.emissiveIntensity = THREE.MathUtils.damp(
        handles.laptopScreenMat.emissiveIntensity,
        st.laptopOpen ? 0.65 : 0.22,
        6,
        dt,
      );

      // 4. Room Lighting (Lights out when Monita sleeps in bed!)
      const targetKey = st.lightsOff ? 0.14 : 1.55;
      const targetHemi = st.lightsOff ? 0.22 : 0.9;
      const targetLamp = st.lightsOff ? 0.15 : 0.9;
      const targetFairy = st.lightsOff || st.pillowCaveOpen ? 1.15 : 0.5;
      handles.roomLights.key.intensity = THREE.MathUtils.damp(handles.roomLights.key.intensity, targetKey, 4, dt);
      handles.roomLights.hemi.intensity = THREE.MathUtils.damp(handles.roomLights.hemi.intensity, targetHemi, 4, dt);
      handles.roomLights.lamp.intensity = THREE.MathUtils.damp(handles.roomLights.lamp.intensity, targetLamp, 4, dt);
      handles.roomLights.fairy.intensity = THREE.MathUtils.damp(handles.roomLights.fairy.intensity, targetFairy, 4, dt);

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

      // 7. Sun ("Runde Banane am Himmel") gentle pulse
      handles.sunMesh.scale.setScalar(1 + Math.sin(elapsed * 2.1) * 0.035);
      handles.sunMesh.scale.z = 0.35;

      // 8. Monita Walking & State Animations
      const m = handles.monita;
      const walk = walkQueueRef.current;

      if (walk && walk.active) {
        // Ensure Monita gets back onto the floor smoothly before walking
        m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 10, dt);
        m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0, 8, dt);
        m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, 0, 8, dt);

        _vecA.set(walk.targetPos.x - m.root.position.x, 0, walk.targetPos.z - m.root.position.z);
        const dist = _vecA.length();
        if (dist > 0.08) {
          _vecA.normalize();
          const speed = 2.1;
          m.root.position.x += _vecA.x * Math.min(speed * dt, dist);
          m.root.position.z += _vecA.z * Math.min(speed * dt, dist);

          const targetYaw = Math.atan2(_vecA.x, _vecA.z);
          // Shortest angular interpolation
          let diff = targetYaw - m.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          m.root.rotation.y += diff * Math.min(1, dt * 10);

          walkPhase += dt * 11;
          m.leftLeg.rotation.x = Math.sin(walkPhase) * 0.55;
          m.rightLeg.rotation.x = -Math.sin(walkPhase) * 0.55;
          m.leftArm.rotation.x = -Math.sin(walkPhase) * 0.45;
          m.rightArm.rotation.x = Math.sin(walkPhase) * 0.45;
          m.bodyGroup.position.y = Math.abs(Math.sin(walkPhase)) * 0.035;
          m.headGroup.rotation.x = 0;

          stepTimer += dt;
          if (stepTimer > 0.28) {
            stepTimer = 0;
            soundEngine.playStep();
          }
        } else {
          // Arrived! Face the interactive object
          walk.active = false;
          _vecB.set(walk.lookTarget.x - m.root.position.x, 0, walk.lookTarget.z - m.root.position.z);
          if (_vecB.lengthSq() > 0.001) {
            m.root.rotation.y = Math.atan2(_vecB.x, _vecB.z);
          }
          callbacksRef.current.onArriveAtObject(walk.id);
        }
      } else {
        // Pose by current MonitaAction
        if (st.actionState === 'sleeping') {
          // Snuggled horizontally under the blanket
          m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -2.2, 6, dt);
          m.root.position.z = THREE.MathUtils.damp(m.root.position.z, -2.18, 6, dt);
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0.52, 6, dt);
          m.root.rotation.y = THREE.MathUtils.damp(m.root.rotation.y, 0, 6, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 1.38, 6, dt);
          m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, -0.1, 6, dt);
          m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, -0.4, 6, dt);
          m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -0.4, 6, dt);
          m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, 0, 6, dt);
          m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, 0, 6, dt);
        } else if (st.actionState === 'pillow_cave') {
          // Climbed inside the glowing pillow cave on the bed!
          m.root.position.x = THREE.MathUtils.damp(m.root.position.x, -2.2, 6, dt);
          m.root.position.z = THREE.MathUtils.damp(m.root.position.z, -1.66, 6, dt);
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0.64, 6, dt);
          m.root.rotation.y = THREE.MathUtils.damp(m.root.rotation.y, 0.35, 6, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0.08, 6, dt);
          m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, -0.16, 6, dt);
          m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, -1.25, 6, dt);
          m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, -1.25, 6, dt);
          m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, -0.35, 6, dt);
          m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -0.35, 6, dt);
          m.headGroup.rotation.x = Math.sin(elapsed * 2) * 0.06;
        } else if (st.actionState === 'reaching_sun') {
          // Jumping & reaching vainly for the round banana in the sky!
          const jump = Math.abs(Math.sin(elapsed * 4.5)) * 0.28;
          m.root.position.y = jump;
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, -0.06, 6, dt);
          m.bodyGroup.position.y = 0;
          m.headGroup.rotation.x = -0.38;
          m.leftArm.rotation.x = -2.6 + Math.sin(elapsed * 9) * 0.25;
          m.rightArm.rotation.x = -2.6 - Math.sin(elapsed * 9) * 0.25;
          m.leftLeg.rotation.x = Math.sin(elapsed * 4.5) * 0.25;
          m.rightLeg.rotation.x = -Math.sin(elapsed * 4.5) * 0.25;
        } else {
          // Gentle cozy idle breathing / swaying
          m.root.position.y = THREE.MathUtils.damp(m.root.position.y, 0, 8, dt);
          m.bodyGroup.rotation.x = THREE.MathUtils.damp(m.bodyGroup.rotation.x, 0, 8, dt);
          m.bodyGroup.position.y = THREE.MathUtils.damp(m.bodyGroup.position.y, Math.sin(elapsed * 2.2) * 0.012, 8, dt);
          m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, 0, 8, dt);
          m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, 0, 8, dt);
          m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, Math.sin(elapsed * 1.6) * 0.05, 8, dt);
          m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, -Math.sin(elapsed * 1.6) * 0.05, 8, dt);
          const lookUp = st.actionState === 'admiring' ? -0.28 : 0;
          m.headGroup.rotation.x = THREE.MathUtils.damp(m.headGroup.rotation.x, lookUp, 6, dt);
          m.headGroup.rotation.z = Math.sin(elapsed * 1.3) * 0.04;
        }
      }

      // Expressive tail wave
      m.tailSegments.forEach((seg, idx) => {
        seg.rotation.z = Math.sin(elapsed * 2.8 - idx * 0.6) * 0.18;
      });

      // Blink animation
      blinkTimer -= dt;
      if (blinkTimer < 0) {
        if (blinkTimer < -0.14) {
          blinkTimer = 2.4 + Math.random() * 2.4;
          m.eyelids.forEach((e) => (e.scale.y = 0.05));
        } else {
          const closed = st.actionState === 'sleeping' ? 1 : 0.95;
          m.eyelids.forEach((e) => (e.scale.y = closed));
        }
      } else if (st.actionState === 'sleeping') {
        m.eyelids.forEach((e) => (e.scale.y = 1));
      } else {
        m.eyelids.forEach((e) => (e.scale.y = 0.05));
      }

      // Subtle Koala bob when telling story
      if (st.actionState === 'listening_koala') {
        handles.koalaPlush.rotation.z = Math.sin(elapsed * 4.5) * 0.08;
      } else {
        handles.koalaPlush.rotation.z = THREE.MathUtils.damp(handles.koalaPlush.rotation.z, 0, 6, dt);
      }

      // 9. 3D Fireworks Trigger & Update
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
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envTex.dispose();
      fwGeo.dispose();
      fwMats.forEach((m) => m.dispose());
      handles.disposables.geometries.forEach((g) => g.dispose());
      handles.disposables.materials.forEach((m) => m.dispose());
      handles.disposables.textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full select-none" />;
}
