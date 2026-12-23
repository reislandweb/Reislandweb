import * as THREE from 'three';
import { COLORS, STREET, WORLD } from './config.js';
import { SERVICES } from '../data/services.js';
import { createRoad, glow, mulberry32, polar, solid } from './utils.js';

// ─────────────────────────────────────────────────────────────
// MUNDO: ambiente, luces, estrellas, calle de entrada, carreteras
// a las islas, ciudad alrededor del núcleo y tráfico de luces.
// ─────────────────────────────────────────────────────────────

export function buildWorld(scene) {
  const group = new THREE.Group();
  group.name = 'mundo';
  scene.add(group);

  scene.background = new THREE.Color(COLORS.bg);
  scene.fog = new THREE.FogExp2(COLORS.bg, 0.0042);

  // ── Luces ──────────────────────────────────────────────────
  scene.add(new THREE.HemisphereLight('#5d7bff', '#0a0f25', 1.1));
  const key = new THREE.DirectionalLight('#8fb0ff', 1.1);
  key.position.set(30, 60, 40);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#8b5cf6', 0.8);
  rim.position.set(-40, 30, -50);
  scene.add(rim);

  // ── Estrellas y polvo luminoso ─────────────────────────────
  const rnd = mulberry32(11);
  const starCount = 1800;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 260 + rnd() * 200;
    const a = rnd() * Math.PI * 2;
    const b = Math.acos(rnd() * 1.6 - 0.8);
    starPos[i * 3] = r * Math.sin(b) * Math.cos(a);
    starPos[i * 3 + 1] = Math.abs(r * Math.cos(b)) * 0.8 + 10;
    starPos[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: new THREE.Color('#9fd8ff').multiplyScalar(1.4), size: 1.6, sizeAttenuation: false, fog: false })
  );
  group.add(stars);

  const dustCount = 420;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (rnd() - 0.5) * 150;
    dustPos[i * 3 + 1] = rnd() * 40 - 6;
    dustPos[i * 3 + 2] = (rnd() - 0.5) * 190 + 10;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: new THREE.Color(COLORS.cyan).multiplyScalar(1.5),
      size: 0.28,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(dust);

  // Rejilla lejana (el "vacío digital" bajo las islas)
  const grid = new THREE.GridHelper(700, 70, COLORS.violet, COLORS.cyan);
  grid.position.y = -55;
  grid.material.transparent = true;
  grid.material.opacity = 0.18;
  group.add(grid);

  // ── Calle de entrada ───────────────────────────────────────
  group.add(createRoad(new THREE.Vector3(0, 0, 96), new THREE.Vector3(0, 0, WORLD.plazaRadius), STREET.width));

  // Pilonas LED a ambos lados + arcos
  const pylonGeo = new THREE.BoxGeometry(0.26, 3.4, 0.26);
  const capGeo = new THREE.BoxGeometry(0.42, 0.14, 0.42);
  const zs = [];
  for (let z = 90; z > 24; z -= 6) zs.push(z);
  const pylons = new THREE.InstancedMesh(pylonGeo, solid('#141c36', 0.7, 0.3), zs.length * 2);
  const capsL = new THREE.InstancedMesh(capGeo, glow(COLORS.cyan, 2), zs.length);
  const capsR = new THREE.InstancedMesh(capGeo, glow(COLORS.violet, 2), zs.length);
  const d = new THREE.Object3D();
  zs.forEach((z, i) => {
    [-1, 1].forEach((side, k) => {
      d.position.set(side * (STREET.width / 2 + 0.7), 1.7, z);
      d.updateMatrix();
      pylons.setMatrixAt(i * 2 + k, d.matrix);
      d.position.y = 3.45;
      d.updateMatrix();
      (side < 0 ? capsL : capsR).setMatrixAt(i, d.matrix);
    });
  });
  group.add(pylons, capsL, capsR);

  [80, 58, 36].forEach((z, i) => {
    const arch = new THREE.Group();
    const w = STREET.width + 2.4;
    const col = solid('#141c36', 0.7, 0.3);
    [-1, 1].forEach((s) => {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.4, 0.4), col);
      c.position.set((s * w) / 2, 3.2, 0);
      arch.add(c);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 6, 0.08), glow(i % 2 ? COLORS.violet : COLORS.cyan, 1.8));
      led.position.set((s * w) / 2, 3.2, -0.22);
      arch.add(led);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.4, 0.4), col);
    beam.position.y = 6.4;
    arch.add(beam);
    const beamLed = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.1), glow(i % 2 ? COLORS.cyan : COLORS.violet, 2));
    beamLed.position.set(0, 6.18, -0.22);
    arch.add(beamLed);
    arch.position.z = z;
    group.add(arch);
  });

  // ── Carreteras a las islas ─────────────────────────────────
  const roads = [];
  SERVICES.forEach((s, i) => {
    const a = polar(s.angle, WORLD.platformRadius - 1);
    const b = polar(s.angle, WORLD.islandRadius - WORLD.islandSize + 1);
    const road = createRoad(a, b, 4, i % 2 ? COLORS.violet : COLORS.cyan, i % 2 ? COLORS.cyan : COLORS.violet);
    group.add(road);
    roads.push({ a, b });
  });

  // ── Ciudad alrededor del núcleo ────────────────────────────
  const corridors = [90, ...SERVICES.map((s) => s.angle)].map((deg) => THREE.MathUtils.degToRad(deg));
  const buildings = [];
  let guard = 0;
  while (buildings.length < 78 && guard++ < 2000) {
    const r = 11.5 + rnd() * 8.5;
    const a = rnd() * Math.PI * 2;
    const w = 1.3 + rnd() * 1.9;
    const dd = 1.3 + rnd() * 1.9;
    if (r + Math.max(w, dd) > WORLD.platformRadius - 0.6) continue;
    const margin = Math.asin(Math.min(1, (3.4 + Math.max(w, dd) * 0.5) / r));
    const blocked = corridors.some((c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) < margin);
    if (blocked) continue;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    // evita solapes
    if (buildings.some((b) => Math.hypot(b.x - x, b.z - z) < (b.size + Math.max(w, dd)) * 0.72)) continue;
    const height = 2 + rnd() * 9 * (1.15 - (r - 11) / 12);
    buildings.push({ x, z, w, d: dd, h: height, size: Math.max(w, dd) });
  }

  const unit = new THREE.BoxGeometry(1, 1, 1);
  unit.translate(0, 0.5, 0);
  const bodies = new THREE.InstancedMesh(unit, solid('#0d1428', 0.75, 0.35, { emissive: '#070c1e' }), buildings.length);
  const stripTotal = buildings.reduce((n, b) => n + Math.max(2, Math.floor(b.h / 2.2)), 0);
  const strips = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.9, 1.9) }), stripTotal);
  const cyanC = new THREE.Color(COLORS.cyan);
  const violetC = new THREE.Color(COLORS.violet);
  let si = 0;
  buildings.forEach((b, i) => {
    d.position.set(b.x, 0, b.z);
    d.scale.set(b.w, b.h, b.d);
    d.rotation.set(0, 0, 0);
    d.updateMatrix();
    bodies.setMatrixAt(i, d.matrix);
    const n = Math.max(2, Math.floor(b.h / 2.2));
    const tint = rnd() > 0.5 ? cyanC : violetC;
    for (let k = 0; k < n; k++) {
      d.position.set(b.x, (b.h * (k + 0.6)) / n, b.z);
      d.scale.set(b.w + 0.07, 0.07, b.d + 0.07);
      d.updateMatrix();
      strips.setMatrixAt(si, d.matrix);
      strips.setColorAt(si, tint);
      si++;
    }
  });
  d.scale.set(1, 1, 1);
  group.add(bodies, strips);

  // ── Tráfico de luces (coches) ──────────────────────────────
  const lanes = [{ a: new THREE.Vector3(0, 0, 96), b: new THREE.Vector3(0, 0, WORLD.plazaRadius + 1.5) }, ...roads];
  const cars = [];
  lanes.forEach((lane, li) => {
    const dir = new THREE.Vector3().subVectors(lane.b, lane.a);
    const len = dir.length();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
    const n = li === 0 ? 7 : 2;
    for (let k = 0; k < n; k++) {
      cars.push({
        lane, len, perp,
        yaw: Math.atan2(dir.x, dir.z),
        offset: rnd(),
        speed: 5 + rnd() * 5,
        side: k % 2 ? 1.1 : -1.1,
        reverse: k % 2 === 1,
      });
    }
  });
  const carMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.2, 1.1), glow('#d8f6ff', 2.4), cars.length);
  group.add(carMesh);

  const tmp = new THREE.Vector3();
  function update(t, dt) {
    dust.rotation.y += dt * 0.01;
    dust.position.y = Math.sin(t * 0.2) * 0.8;
    cars.forEach((c, i) => {
      let u = (c.offset + (t * c.speed) / c.len) % 1;
      if (c.reverse) u = 1 - u;
      tmp.lerpVectors(c.lane.a, c.lane.b, u).addScaledVector(c.perp, c.side);
      d.position.set(tmp.x, 0.2, tmp.z);
      d.rotation.set(0, c.yaw, 0);
      d.updateMatrix();
      carMesh.setMatrixAt(i, d.matrix);
    });
    d.rotation.set(0, 0, 0);
    carMesh.instanceMatrix.needsUpdate = true;
  }

  return { group, update };
}
