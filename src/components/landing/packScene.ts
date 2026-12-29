import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * A battery pack that opens as `progress` runs 0 to 1:
 * lid off, modules apart, then every cell stands at its own state of health.
 * Frames are only drawn while something is moving.
 */
export interface PackScene {
  setProgress(p: number): void;
  setPointer(x: number, y: number): void;
  resize(): void;
  dispose(): void;
}

const COLS = 4;
const ROWS = 2;
const CELLS = 11;
const MOD_W = 1.72;
const MOD_D = 2.2;
const CELL_H = 0.62;

const REUSE = new THREE.Color('#1c7a68');
const SECOND = new THREE.Color('#e0a526');
const RECYCLE = new THREE.Color('#b0541f');
const RAW = new THREE.Color('#aeb8bb');

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Repeatable illustrative reading per cell: neighbours age alike, a few fail early. */
const health = (m: number, c: number) => {
  const wobble = Math.sin(m * 12.9 + c * 4.7) * 0.5 + Math.sin(m * 3.1 + c * 1.3) * 0.5;
  const weak = (m * 7 + c * 5) % 23 === 0 ? -0.26 : 0;
  return Math.min(0.97, Math.max(0.38, 0.79 + wobble * 0.13 + weak));
};

export function createPackScene(canvas: HTMLCanvasElement, onReady?: () => void): PackScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.position.set(-5, 10, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  scene.add(key);

  const pack = new THREE.Group();
  scene.add(pack);

  const disposables: { dispose(): void }[] = [env, pmrem];
  const own = <T extends { dispose(): void }>(x: T): T => (disposables.push(x), x);
  const metal = (color: string, roughness: number, metalness = 0.9) =>
    own(new THREE.MeshStandardMaterial({ color, roughness, metalness }));

  const casing = metal('#c9d0d2', 0.38);
  const graphite = metal('#2b3336', 0.55, 0.5);
  const copper = metal('#c0703a', 0.3, 1);
  const flame = metal('#b5122e', 0.45, 0.2);

  const box = (w: number, h: number, d: number, r: number, mat: THREE.Material, parent: THREE.Object3D) => {
    const mesh = new THREE.Mesh(own(new RoundedBoxGeometry(w, h, d, 3, r)), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Floor shadow
  const floor = new THREE.Mesh(own(new THREE.PlaneGeometry(40, 40)), own(new THREE.ShadowMaterial({ opacity: 0.2 })));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.62;
  floor.receiveShadow = true;
  scene.add(floor);

  // Tray: a base and four walls, with mounting lugs
  const W = COLS * (MOD_W + 0.12) + 0.4;
  const D = ROWS * (MOD_D + 0.14) + 0.4;
  const tray = new THREE.Group();
  pack.add(tray);
  box(W, 0.16, D, 0.06, graphite, tray).position.y = -0.5;
  for (const s of [-1, 1]) {
    box(W, 0.92, 0.12, 0.05, casing, tray).position.set(0, -0.05, (s * D) / 2);
    box(0.12, 0.92, D, 0.05, casing, tray).position.set((s * W) / 2, -0.05, 0);
    for (let i = 0; i < 4; i++) {
      box(0.42, 0.1, 0.3, 0.04, casing, tray).position.set(-W / 2 + W * ((i + 0.5) / 4), -0.42, s * (D / 2 + 0.16));
    }
  }
  // High-voltage plugs on the side facing the reader
  for (const x of [-0.55, 0.55]) box(0.62, 0.34, 0.26, 0.05, flame, tray).position.set(x, 0, D / 2 + 0.14);

  // Lid with pressed ribs
  const lid = new THREE.Group();
  pack.add(lid);
  box(W + 0.1, 0.13, D + 0.1, 0.06, casing, lid);
  for (let i = 0; i < 9; i++) {
    box(0.26, 0.07, D - 0.9, 0.034, casing, lid).position.set(-W / 2 + 0.7 + i * ((W - 1.4) / 8), 0.08, 0);
  }

  // Modules
  const modules: { group: THREE.Group; cover: THREE.Group; x: number; z: number }[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const group = new THREE.Group();
      const cover = new THREE.Group();
      const x = (c - (COLS - 1) / 2) * (MOD_W + 0.12);
      const z = (r - (ROWS - 1) / 2) * (MOD_D + 0.14);
      box(MOD_W, 0.08, MOD_D, 0.03, graphite, group).position.y = -0.36;
      for (const s of [-1, 1]) box(0.05, 0.6, MOD_D, 0.02, casing, group).position.set(s * (MOD_W / 2 - 0.02), -0.05, 0);
      box(MOD_W, 0.06, MOD_D, 0.028, graphite, cover);
      for (const s of [-1, 1]) box(MOD_W - 0.3, 0.05, 0.16, 0.02, copper, cover).position.set(0, 0.05, s * 0.72);
      pack.add(group);
      group.add(cover);
      modules.push({ group, cover, x, z });
    }
  }

  // Cells: one instanced mesh each for bodies and terminals
  const total = modules.length * CELLS;
  const body = new THREE.InstancedMesh(
    own(new RoundedBoxGeometry(0.128, CELL_H, MOD_D - 0.2, 2, 0.025)),
    own(new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.45 })),
    total,
  );
  const post = new THREE.InstancedMesh(own(new RoundedBoxGeometry(0.07, 0.05, 0.2, 2, 0.015)), copper, total * 2);
  for (const m of [body, post]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    pack.add(m);
  }
  const readings = Array.from({ length: total }, (_, i) => health(Math.floor(i / CELLS), i % CELLS));
  const mat4 = new THREE.Matrix4();
  const tint = new THREE.Color();

  const state = { p: 0, px: 0, py: 0 };
  const target = { p: 0, px: 0, py: 0 };

  function pose(p: number) {
    const open = 0.34 + 0.66 * smooth(0.02, 0.34, p); // starts ajar, so the first view shows what is inside
    const apart = smooth(0.34, 0.66, p);
    const graded = smooth(0.68, 0.98, p);

    lid.position.set(0, 0.47 + open * 1.9 + apart * 7, -open * 0.9);
    lid.rotation.x = -open * 0.2;
    lid.visible = apart < 0.98;
    tray.position.y = -apart * 0.25;

    const spread = 1 + apart * 0.2;
    modules.forEach((m, i) => {
      const lift = apart * (0.35 + 0.12 * ((i * 3) % 4)) * (1 - graded);
      m.group.position.set(m.x * spread, lift, m.z * spread);
      m.cover.position.y = 0.31 + apart * 0.55 + graded * 8;
      m.cover.visible = graded < 0.98;

      for (let c = 0; c < CELLS; c++) {
        const k = i * CELLS + c;
        const soh = readings[k];
        const x = m.x * spread + (c - (CELLS - 1) / 2) * 0.146;
        const z = m.z * spread;
        // Exaggerated so a ten-point gap in health is visible from across the room
        const y = lift + graded * Math.max(0, (soh - 0.38) * 2.6);
        body.setMatrixAt(k, mat4.makeTranslation(x, y, z));
        post.setMatrixAt(k * 2, mat4.makeTranslation(x, y + CELL_H / 2 + 0.015, z - 0.72));
        post.setMatrixAt(k * 2 + 1, mat4.makeTranslation(x, y + CELL_H / 2 + 0.015, z + 0.72));
        tint.copy(RAW).lerp(soh >= 0.8 ? REUSE : soh >= 0.6 ? SECOND : RECYCLE, graded);
        body.setColorAt(k, tint);
      }
    });
    body.instanceMatrix.needsUpdate = post.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
  }

  let narrow = false;
  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    narrow = w < 900;
    // Wide: pack sits right of the copy. Narrow: pack sits above it.
    if (narrow) camera.setViewOffset(w, h, 0, h * 0.23, w, h);
    else camera.setViewOffset(w, h, -w * 0.215, 0, w, h);
    camera.updateProjectionMatrix();
    wake();
  }

  let frame = 0;
  let last = 0;
  let ready = false;
  function draw(now: number) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const ease = 1 - Math.exp(-dt * 7);
    let moving = false;
    for (const k of ['p', 'px', 'py'] as const) {
      const d = target[k] - state[k];
      if (Math.abs(d) > 0.0004) {
        state[k] += d * ease;
        moving = true;
      } else state[k] = target[k];
    }
    pose(state.p);

    const fit = narrow ? Math.max(1, 0.98 / camera.aspect) * 20 : Math.max(21.5, 37 / camera.aspect);
    const el = 0.52 + state.p * 0.14 + state.py * 0.05;
    const az = -0.62 + state.p * 0.95 + state.px * 0.1;
    camera.position.set(Math.sin(az) * Math.cos(el) * fit, Math.sin(el) * fit, Math.cos(az) * Math.cos(el) * fit);
    camera.lookAt(0, 0.35, 0);
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady?.();
    }
    if (moving) wake();
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  resize();
  return {
    setProgress(p) {
      target.p = Math.min(1, Math.max(0, p));
      wake();
    },
    setPointer(x, y) {
      target.px = x;
      target.py = y;
      wake();
    },
    resize,
    dispose() {
      cancelAnimationFrame(frame);
      body.dispose();
      post.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
