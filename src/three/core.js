import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLORS, WORLD } from './config.js';
import { glow, glowAdd, solid, textSprite, mulberry32 } from './utils.js';

// ─────────────────────────────────────────────────────────────
// NÚCLEO CENTRAL: plataforma con circuitos LED, pirámide de cristal,
// chip, haz de luz y cerebro luminoso.
//
// ► PARA USAR TU MODELO: guarda  public/models/nucleo.glb  y se coloca
//   en lugar de la pirámide + cerebro procedurales (la plataforma se mantiene).
//   Ajusta `GLB_SCALE` / `GLB_POSITION` más abajo si tu modelo sale grande o pequeño.
// ─────────────────────────────────────────────────────────────
const GLB_SCALE = 1;
const GLB_POSITION = new THREE.Vector3(0, 0, 0);

export function buildCore(scene, { circuit, models }) {
  const group = new THREE.Group();
  group.name = 'nucleo';
  scene.add(group);
  const R = WORLD.platformRadius;

  // ── Plataforma flotante ────────────────────────────────────
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.2, 64), solid('#0a1122', 0.7, 0.4));
  slab.position.y = -0.6;
  group.add(slab);

  const topMat = new THREE.MeshStandardMaterial({
    color: '#04060e',
    metalness: 0.5,
    roughness: 0.5,
    emissive: '#ffffff',
    emissiveMap: circuit,
    emissiveIntensity: 0.75,
  });
  const top = new THREE.Mesh(new THREE.CircleGeometry(R - 0.1, 96), topMat);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.01;
  group.add(top);

  const plazaMat = topMat.clone();
  plazaMat.emissiveIntensity = 1.25;
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(WORLD.plazaRadius, 64), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.02;
  group.add(plaza);

  const ring = (radius, tube, color, intensity, y = 0.06) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 160), glow(color, intensity));
    m.rotation.x = Math.PI / 2;
    m.position.y = y;
    group.add(m);
    return m;
  };
  ring(R, 0.16, COLORS.cyan, 2.8);
  ring(R - 0.9, 0.06, COLORS.violet, 2);
  ring(WORLD.plazaRadius, 0.1, COLORS.violet, 2.6);
  ring(WORLD.plazaRadius - 0.7, 0.05, COLORS.cyan, 2);

  // Cristales de roca bajo la plataforma
  const rockGeo = new THREE.ConeGeometry(R * 0.98, 30, 9, 1);
  const rock = new THREE.Mesh(rockGeo, solid('#0b1a3d', 0.4, 0.6, { flatShading: true, emissive: '#05102a' }));
  rock.rotation.x = Math.PI;
  rock.position.y = -1.2 - 15;
  group.add(rock);
  const rockEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(rockGeo),
    new THREE.LineBasicMaterial({ color: new THREE.Color(COLORS.cyan).multiplyScalar(0.9) })
  );
  rockEdges.rotation.x = Math.PI;
  rockEdges.position.copy(rock.position);
  group.add(rockEdges);

  // Logo en la plaza
  const logo = textSprite(
    [
      { text: 'REISLANDWEB', size: 76, gradient: true, weight: 800 },
      { text: 'DIGITAL SOLUTIONS', size: 34, color: '#aab7d0', weight: 600 },
    ],
    { width: 720, height: 210, scale: 2.1, pill: false }
  );
  logo.position.set(0, 1.5, WORLD.plazaRadius - 2.2);
  group.add(logo);

  // ── Luces del núcleo ───────────────────────────────────────
  const lightA = new THREE.PointLight(COLORS.cyan, 420, 50, 2);
  lightA.position.set(0, 3, 0);
  const lightB = new THREE.PointLight(COLORS.violet, 360, 45, 2);
  lightB.position.set(0, 9, 0);
  group.add(lightA, lightB);

  // ── Pieza central ──────────────────────────────────────────
  const animated = [];
  let brain = null;
  let beam = null;
  let orbit = null;
  let brainMat = null;

  if (models.core) {
    // >>> MODELO REAL nucleo.glb <<<
    const model = models.core.scene;
    model.scale.setScalar(GLB_SCALE);
    model.position.copy(GLB_POSITION);
    group.add(model);
  } else {
    // >>> VERSIÓN PROCEDURAL (se usa mientras no exista nucleo.glb) <<<
    // Plinto
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.8, 0.5, 8), solid('#0c1430', 0.8, 0.3));
    plinth.position.y = 0.25;
    group.add(plinth);
    const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.07, 8, 8), glow(COLORS.cyan, 3));
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.rotation.z = Math.PI / 8;
    plinthRing.position.y = 0.52;
    group.add(plinthRing);

    // Pirámide de cristal
    const pyrGeo = new THREE.ConeGeometry(3.4, 5.4, 4, 1);
    pyrGeo.rotateY(Math.PI / 4);
    const pyramid = new THREE.Mesh(
      pyrGeo,
      new THREE.MeshPhysicalMaterial({
        color: '#1b3d8f',
        emissive: '#0090ff',
        emissiveIntensity: 0.35,
        metalness: 0.2,
        roughness: 0.12,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    pyramid.position.y = 0.5 + 2.7;
    group.add(pyramid);
    const pyrEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(pyrGeo),
      new THREE.LineBasicMaterial({ color: new THREE.Color(COLORS.cyan).multiplyScalar(2.6) })
    );
    pyrEdges.position.copy(pyramid.position);
    group.add(pyrEdges);

    const inner = new THREE.Mesh(pyrGeo, glowAdd(COLORS.violet, 1.6, 0.5));
    inner.scale.setScalar(0.5);
    inner.position.set(0, 0.5 + 1.4, 0);
    group.add(inner);
    animated.push((t) => {
      inner.rotation.y = t * 0.6;
      inner.scale.setScalar(0.5 + Math.sin(t * 1.6) * 0.04);
    });

    // Chip
    const chip = new THREE.Group();
    chip.position.y = 6.2;
    const chipBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 2.6), solid('#0a0f22', 0.9, 0.2));
    chip.add(chipBody);
    const chipEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(chipBody.geometry),
      new THREE.LineBasicMaterial({ color: new THREE.Color(COLORS.cyan).multiplyScalar(3) })
    );
    chip.add(chipEdges);
    for (let i = 0; i < 4; i++) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), glow(i % 2 ? COLORS.violet : COLORS.cyan, 3));
      pad.position.set(i < 2 ? -0.7 : 0.7, 0.12, i % 2 ? -0.7 : 0.7);
      chip.add(pad);
    }
    group.add(chip);

    // Haz de luz pirámide → chip
    beam = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.7, 3.4, 32, 1, true), glowAdd(COLORS.cyan, 1.4, 0.28));
    beam.position.y = 4.55 + 0.9;
    group.add(beam);

    // Cerebro
    brain = createBrain();
    brainMat = brain.material;
    brain.scale.setScalar(1.45);
    brain.position.y = 8.3;
    group.add(brain);

    // Anillos orbitales
    [5.6, 6.6].forEach((r, i) => {
      const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 120), glow(i ? COLORS.violet : COLORS.cyan, 2.6));
      o.position.y = 3 + i * 2.6;
      o.rotation.x = Math.PI / 2 + (i ? -0.35 : 0.35);
      group.add(o);
      animated.push((t) => {
        o.rotation.z = t * (i ? -0.35 : 0.45);
      });
    });

    // Partículas orbitando
    const rnd = mulberry32(5);
    const count = 260;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 3.5 + rnd() * 4;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.5 + rnd() * 10;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    orbit = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: new THREE.Color('#9be9ff').multiplyScalar(1.8),
        size: 0.14,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(orbit);
  }

  function update(t, dt) {
    animated.forEach((fn) => fn(t, dt));
    if (brain) {
      brain.rotation.y += dt * 0.35;
      brain.position.y = 8.3 + Math.sin(t * 1.2) * 0.18;
      brainMat.emissiveIntensity = 1.3 + Math.sin(t * 2.2) * 0.35;
    }
    if (beam) beam.material.opacity = 0.24 + Math.sin(t * 3) * 0.06;
    if (orbit) orbit.rotation.y += dt * 0.18;
    lightA.intensity = 400 + Math.sin(t * 2) * 50;
  }

  return { group, update };
}

// Cerebro procedural: esfera con pliegues (surcos) y dos hemisferios.
function createBrain() {
  let geo = new THREE.IcosahedronGeometry(1, 22);
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo, 1e-4);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    // pliegues: surcos largos y finos
    const fold =
      Math.abs(Math.sin(v.x * 7.5 + v.y * 3.2)) * Math.abs(Math.sin(v.y * 6.8 - v.z * 4.1)) +
      0.6 * Math.abs(Math.sin(v.z * 9.2 + v.x * 2.4));
    const r = 1 + 0.085 * fold;
    v.multiplyScalar(r);
    v.x *= 1.3; // más ancho
    v.y *= 0.92;
    v.z *= 1.12;
    v.x += Math.sign(v.x || 1) * 0.04; // grieta entre hemisferios
    // aplana la base
    if (v.y < -0.55) v.y = -0.55 + (v.y + 0.55) * 0.25;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: '#c75bff',
    emissive: '#a63cff',
    emissiveIntensity: 1.3,
    roughness: 0.45,
    metalness: 0.1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.add(new THREE.Mesh(geo, glowAdd('#ff7be8', 1.2, 0.18)).translateY(0)); // halo suave
  mesh.children[0].scale.setScalar(1.06);
  return mesh;
}
