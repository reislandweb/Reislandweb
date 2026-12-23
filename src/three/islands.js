import * as THREE from 'three';
import gsap from 'gsap';
import { COLORS, WORLD } from './config.js';
import { SERVICES } from '../data/services.js';
import { canvasTexture, glow, glowAdd, polar, roundRect, solid, textSprite, mulberry32 } from './utils.js';

// ─────────────────────────────────────────────────────────────
// ISLAS: una por servicio. Cada isla = base flotante + "props" temáticos.
// Sistema de coordenadas local de cada isla: +Z apunta hacia el núcleo
// (por ahí llega el personaje), -Z es el fondo.
//
// ► PARA USAR TUS MODELOS: guarda  public/models/islas.glb  con un nodo por isla
//   llamado  isla_frontend, isla_saas, isla_api, isla_cloud, isla_ecommerce, isla_ai.
//   Si existe el nodo, sustituye a los props procedurales de esa isla.
// ─────────────────────────────────────────────────────────────

export function buildIslands(scene, { circuit, models }) {
  const group = new THREE.Group();
  group.name = 'islas';
  scene.add(group);

  const islands = new Map();
  const markerGroup = new THREE.Group();
  markerGroup.name = 'marcadores';
  scene.add(markerGroup);
  const hitMeshes = [];

  SERVICES.forEach((service) => {
    const center = polar(service.angle, WORLD.islandRadius);
    const dir = center.clone().setY(0).normalize(); // del núcleo hacia la isla
    const landing = center.clone().addScaledVector(dir, -WORLD.landingOffset);

    const island = new THREE.Group();
    island.name = `isla_${service.id}`;
    island.position.copy(center);
    // el eje local +Z mira hacia el núcleo
    island.rotation.y = Math.atan2(-dir.x, -dir.z);
    group.add(island);

    island.add(createBase(service.color, circuit));

    let update = () => {};
    const glbNode = models.islands?.scene.getObjectByName(`isla_${service.id}`);
    if (glbNode) {
      // >>> MODELO REAL (islas.glb) <<<
      island.add(glbNode.clone(true));
    } else {
      // >>> VERSIÓN PROCEDURAL <<<
      update = PROPS[service.id](island, service.color);
    }

    // Marcador interactivo flotante
    const marker = createMarker(service);
    marker.group.position.copy(center).setY(13.5);
    markerGroup.add(marker.group);

    // Zona clicable invisible
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(WORLD.islandSize + 1, WORLD.islandSize + 1, 18, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.copy(center).setY(7);
    hit.userData.serviceId = service.id;
    scene.add(hit);
    hitMeshes.push(hit);

    islands.set(service.id, {
      service,
      group: island,
      center,
      dir,
      landing,
      update,
      marker,
      // cámara de la vista de sección
      sectionPos: center.clone().addScaledVector(dir, -17).add(new THREE.Vector3(-dir.z * 4.5, 8, dir.x * 4.5)),
      sectionLook: center.clone().add(new THREE.Vector3(0, 3.2, 0)),
    });
  });

  function update(t, dt) {
    islands.forEach((i) => {
      i.update(t, dt);
    });
  }

  return { group, markerGroup, islands, hitMeshes, update };
}

// ── Base flotante ────────────────────────────────────────────
function createBase(color, circuit) {
  const g = new THREE.Group();
  const S = WORLD.islandSize;
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(S, S, 1, 48), solid('#0a1122', 0.7, 0.4));
  slab.position.y = -0.5;
  g.add(slab);

  const top = new THREE.Mesh(
    new THREE.CircleGeometry(S - 0.05, 48),
    new THREE.MeshStandardMaterial({
      color: '#04060e',
      metalness: 0.5,
      roughness: 0.5,
      emissive: '#ffffff',
      emissiveMap: circuit,
      emissiveIntensity: 0.9,
    })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.01;
  g.add(top);

  const edge = new THREE.Mesh(new THREE.TorusGeometry(S, 0.13, 8, 96), glow(color, 2.8));
  edge.rotation.x = Math.PI / 2;
  edge.position.y = 0.04;
  g.add(edge);

  const rockGeo = new THREE.ConeGeometry(S * 0.98, 13, 8, 1);
  const rock = new THREE.Mesh(rockGeo, solid('#0b1a3d', 0.4, 0.6, { flatShading: true, emissive: '#05102a' }));
  rock.rotation.x = Math.PI;
  rock.position.y = -1 - 6.5;
  g.add(rock);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(rockGeo),
    new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.9) })
  );
  edges.rotation.x = Math.PI;
  edges.position.copy(rock.position);
  g.add(edges);

  const light = new THREE.PointLight(color, 160, 26, 2);
  light.position.set(0, 5, 0);
  g.add(light);
  return g;
}

// ── Marcador flotante clicable ───────────────────────────────
function createMarker(service) {
  const group = new THREE.Group();
  const label = textSprite(
    [
      { text: String(service.index).padStart(2, '0') + ' · ' + service.name, size: 40, weight: 700 },
      { text: service.short, size: 26, color: '#aab7d0', weight: 500 },
    ],
    { width: 760, height: 170, scale: 3.6, border: service.color }
  );
  label.material.depthTest = false;
  label.renderOrder = 10;
  label.position.y = 2.2;
  group.add(label);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 48), glow(service.color, 3));
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), glow(service.color, 3.2));
  group.add(core);

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 12, 6), glowAdd(service.color, 1.6, 0.45));
  beam.position.y = -6;
  group.add(beam);

  const state = { fade: 1, hover: 0 };
  const baseOpacity = beam.material.opacity;
  function update(t, fade, hovered) {
    state.fade = fade;
    group.visible = fade > 0.01;
    group.position.y = 13.5 + Math.sin(t * 1.4 + service.index) * 0.4;
    ring.rotation.z = t * 1.2;
    core.rotation.y = t * 1.5;
    state.hover += ((hovered ? 1 : 0) - state.hover) * 0.15;
    const s = 1 + state.hover * 0.22;
    label.scale.set(label.userData.sx * s, label.userData.sy * s, 1);
    ring.scale.setScalar(1 + state.hover * 0.5);
    label.material.opacity = fade;
    beam.material.opacity = baseOpacity * fade * (1 + state.hover);
  }
  label.userData.sx = label.scale.x;
  label.userData.sy = label.scale.y;
  return { group, update };
}

// ─────────────────────────────────────────────────────────────
// PROPS por servicio. Cada función añade objetos a la isla y
// devuelve una función update(t, dt) para animarlos.
// ─────────────────────────────────────────────────────────────
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
};

const PROPS = {
  // ── FRONTEND & 3D WEB ──────────────────────────────────────
  frontend(g, color) {
    // Pantalla curva con "código"
    const tex = canvasTexture((c, w, h) => {
      const bg = c.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#0a1230');
      bg.addColorStop(1, '#1a0f3d');
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#00f0ff';
      c.font = '700 64px "Segoe UI", sans-serif';
      c.fillText('THREE.JS', 50, 96);
      const colors = ['#00f0ff', '#8b5cf6', '#e6f1ff', '#7dd3fc'];
      for (let i = 0; i < 11; i++) {
        c.fillStyle = colors[i % 4];
        const indent = (i % 3) * 40;
        roundRect(c, 50 + indent, 140 + i * 36, 160 + ((i * 97) % 380), 14, 7);
        c.fill();
      }
      c.strokeStyle = 'rgba(0,240,255,.6)';
      c.lineWidth = 4;
      c.strokeRect(14, 14, w - 28, h - 28);
    }, 1024, 440);
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1; // se ve por dentro del cilindro: evita el efecto espejo
    const screen = new THREE.Mesh(
      new THREE.CylinderGeometry(7, 7, 4.2, 48, 1, true, Math.PI - 0.95, 1.9),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, color: new THREE.Color(1.4, 1.4, 1.4) })
    );
    screen.position.y = 2.8;
    g.add(screen);

    // Holograma: nudo wireframe
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.1, 0.28, 140, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), wireframe: true })
    );
    knot.position.set(0, 3.2, 0.5);
    g.add(knot);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.35, 24), solid('#101a38', 0.8, 0.3));
    pedestal.position.y = 0.18;
    g.add(pedestal);
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 8, 40), glow(COLORS.violet, 3));
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.4;
    g.add(pedRing);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 2.6, 24, 1, true), glowAdd(color, 1.2, 0.14));
    cone.position.y = 1.6;
    g.add(cone);

    // Mesa con portátil
    g.add(box(3, 0.12, 1.3, solid('#101a38', 0.8, 0.3), -3.6, 0.9, 2.4));
    [-4.6, -2.6].forEach((x) => g.add(box(0.1, 0.9, 0.1, solid('#101a38'), x, 0.45, 2.4)));
    g.add(box(1.1, 0.06, 0.8, solid('#1b2548', 0.8, 0.3), -3.6, 1, 2.4));
    const lid = box(1.1, 0.7, 0.05, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 1.7, 2.1) }), -3.6, 1.38, 2.0);
    lid.rotation.x = -0.25;
    g.add(lid);

    // Cubos orbitando
    const cubes = [];
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), glow(i % 2 ? COLORS.violet : COLORS.cyan, 2.6));
      g.add(c);
      cubes.push(c);
    }
    return (t) => {
      knot.rotation.x = t * 0.5;
      knot.rotation.y = t * 0.7;
      knot.position.y = 3.2 + Math.sin(t * 1.3) * 0.15;
      cubes.forEach((c, i) => {
        const a = t * 0.8 + (i / cubes.length) * Math.PI * 2;
        c.position.set(Math.cos(a) * 2.6, 3.2 + Math.sin(a * 2) * 0.6, 0.5 + Math.sin(a) * 2.6);
        c.rotation.set(t, t * 1.3, 0);
      });
    };
  },

  // ── APP WEB & SAAS ─────────────────────────────────────────
  saas(g, color) {
    // Torre de oficinas
    const tower = box(3, 9, 3, solid('#0d1428', 0.75, 0.35), -3.2, 4.5, -2.6);
    g.add(tower);
    for (let i = 0; i < 8; i++) {
      g.add(box(3.1, 0.09, 3.1, glow(i % 2 ? COLORS.violet : COLORS.cyan, 2.3), -3.2, 1 + i * 1.05, -2.6));
    }
    // Átomo (React)
    const atom = new THREE.Group();
    atom.position.set(-3.2, 10.6, -2.6);
    for (let i = 0; i < 3; i++) {
      const e = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.05, 8, 64), glow(color, 3));
      e.scale.y = 0.4;
      e.rotation.z = (i * Math.PI) / 3;
      atom.add(e);
    }
    atom.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), glow(COLORS.cyan, 3.4)));
    g.add(atom);

    // Paneles de dashboard flotantes
    const panelTex = (seed) =>
      canvasTexture((c, w, h) => {
        const rnd = mulberry32(seed);
        c.fillStyle = '#070d22';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(0,240,255,.7)';
        c.lineWidth = 4;
        c.strokeRect(6, 6, w - 12, h - 12);
        for (let i = 0; i < 9; i++) {
          const bh = 30 + rnd() * 150;
          c.fillStyle = i % 2 ? '#8b5cf6' : '#00f0ff';
          c.fillRect(30 + i * 52, h - 30 - bh, 36, bh);
        }
        c.fillStyle = '#e6f1ff';
        c.font = '700 30px "Segoe UI", sans-serif';
        c.fillText('DASHBOARD', 28, 52);
      }, 512, 320);
    const panels = [0, 1].map((i) => {
      const p = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 2.25),
        new THREE.MeshBasicMaterial({ map: panelTex(3 + i), side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.5, 1.5) })
      );
      p.position.set(1.8 + i * 1.2, 3.2 + i * 1.5, -1 + i * 2.3);
      p.rotation.y = -0.5 + i * 0.25;
      g.add(p);
      return p;
    });
    // Escritorio
    g.add(box(3.2, 0.1, 1.4, solid('#101a38', 0.8, 0.3), 0.8, 0.8, 3));
    [-0.5, 2.1].forEach((x) => g.add(box(0.1, 0.8, 0.1, solid('#101a38'), x, 0.4, 3)));
    g.add(box(1.2, 0.7, 0.05, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.6, 2) }), 0.8, 1.3, 2.7));
    return (t) => {
      atom.rotation.y = t * 0.8;
      panels.forEach((p, i) => {
        p.position.y = 3.2 + i * 1.5 + Math.sin(t * 1.2 + i) * 0.15;
      });
    };
  },

  // ── API & BACKEND ──────────────────────────────────────────
  api(g, color) {
    const rackMat = solid('#0d1428', 0.8, 0.3);
    const racks = [-3.5, -1.2, 1.1].map((x, i) => {
      const r = box(1.6, 4 - i * 0.4, 1.4, rackMat, x, (4 - i * 0.4) / 2, -3);
      g.add(r);
      return r;
    });
    // LEDs de los racks (instanciados, parpadean)
    const ledGeo = new THREE.BoxGeometry(0.16, 0.08, 0.05);
    const ledCount = 3 * 12;
    const leds = new THREE.InstancedMesh(ledGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 2, 2) }), ledCount);
    const dummy = new THREE.Object3D();
    const ledState = [];
    let n = 0;
    racks.forEach((r, ri) => {
      for (let k = 0; k < 12; k++) {
        dummy.position.set(r.position.x - 0.5 + (k % 3) * 0.5, 0.5 + Math.floor(k / 3) * 0.7, -3 + 0.73);
        dummy.updateMatrix();
        leds.setMatrixAt(n, dummy.matrix);
        ledState.push({ on: Math.random() > 0.4, i: n });
        n++;
      }
    });
    g.add(leds);
    const cyanC = new THREE.Color(COLORS.cyan);
    const violetC = new THREE.Color(COLORS.violet);
    const offC = new THREE.Color('#0b1430');
    const setLeds = () => ledState.forEach((l) => leds.setColorAt(l.i, l.on ? (l.i % 2 ? violetC : cyanC) : offC));
    setLeds();

    // Base de datos (discos apilados)
    for (let i = 0; i < 4; i++) {
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.5, 28), solid('#101a38', 0.8, 0.3)).translateX(3.6).translateY(0.3 + i * 0.7).translateZ(-1.5));
      const r = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 6, 28), glow(i % 2 ? COLORS.violet : COLORS.cyan, 2.8));
      r.rotation.x = Math.PI / 2;
      r.position.set(3.6, 0.56 + i * 0.7, -1.5);
      g.add(r);
    }

    // Engranajes
    const makeGear = (radius, teeth, mat) => {
      const gear = new THREE.Group();
      gear.add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.35, 24), solid('#1b2548', 0.8, 0.3)));
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        const tooth = box(0.32, 0.35, 0.3, mat, Math.cos(a) * (radius + 0.1), 0, Math.sin(a) * (radius + 0.1));
        tooth.rotation.y = -a;
        gear.add(tooth);
      }
      gear.add(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.35, radius * 0.35, 0.4, 16), glow(color, 2.8)));
      gear.rotation.x = Math.PI / 2;
      return gear;
    };
    const gearA = makeGear(1.2, 12, glow(COLORS.cyan, 1.8));
    gearA.position.set(-1.8, 1.6, 2);
    const gearB = makeGear(0.85, 9, glow(COLORS.violet, 1.8));
    gearB.position.set(0.5, 1.2, 2.05);
    g.add(gearA, gearB);

    // Paquetes de datos viajando entre racks y gear
    const packets = [];
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), glow(i % 2 ? COLORS.violet : COLORS.cyan, 3));
      g.add(p);
      packets.push(p);
    }
    let blink = 0;
    return (t, dt) => {
      gearA.rotation.y = t * 0.8;
      gearB.rotation.y = -t * 0.8 * (12 / 9) + 0.2;
      packets.forEach((p, i) => {
        const u = (t * 0.35 + i / packets.length) % 1;
        p.position.set(THREE.MathUtils.lerp(-3.5, 3.6, u), 0.9 + Math.sin(u * Math.PI) * 2.2, THREE.MathUtils.lerp(-2.4, -1.5, u));
        p.rotation.set(t * 2, t * 2, 0);
      });
      blink += dt;
      if (blink > 0.35) {
        blink = 0;
        ledState.forEach((l) => {
          if (Math.random() > 0.8) l.on = !l.on;
        });
        setLeds();
        leds.instanceColor.needsUpdate = true;
      }
    };
  },

  // ── OPTIMIZACIÓN Y NUBE ────────────────────────────────────
  cloud(g, color) {
    // Nube
    const cloud = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#cfe6ff', emissive: '#4aa8ff', emissiveIntensity: 0.55, roughness: 0.9 });
    [[0, 0, 0, 1.7], [1.6, -0.2, 0.2, 1.3], [-1.6, -0.2, 0, 1.25], [0.6, 0.8, -0.2, 1.2], [-0.8, 0.6, 0.3, 1.0], [2.6, -0.5, 0, 0.9]].forEach(([x, y, z, r]) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), cloudMat);
      s.position.set(x, y, z);
      cloud.add(s);
    });
    cloud.position.set(0, 7.2, -1.5);
    g.add(cloud);

    // Servidores
    for (let i = 0; i < 3; i++) {
      g.add(box(2.4, 0.9, 1.6, solid('#0d1428', 0.8, 0.3), 0, 0.5 + i * 1.0, -1.5));
      g.add(box(2.45, 0.08, 1.65, glow(i % 2 ? COLORS.violet : COLORS.cyan, 2.4), 0, 0.98 + i * 1.0, -1.5));
    }
    // Haz tierra → nube
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 3.4, 24, 1, true), glowAdd(color, 1.4, 0.25));
    beam.position.set(0, 4.7, -1.5);
    g.add(beam);

    // Escudo (seguridad)
    const shield = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(3.6 + i * 0.5, 0.05, 8, 80), glow(i ? COLORS.cyan : COLORS.violet, 2.6));
      r.rotation.x = Math.PI / 2 + (i ? 0.3 : -0.3);
      shield.add(r);
    }
    shield.position.set(0, 3.5, -1.5);
    g.add(shield);

    // Satélite
    const sat = new THREE.Group();
    sat.add(box(0.5, 0.35, 0.35, solid('#1b2548'), 0, 0, 0));
    sat.add(box(1.3, 0.05, 0.5, glow(COLORS.cyan, 2), 0, 0, 0));
    g.add(sat);

    // Gauge de rendimiento
    const gauge = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.14, 8, 48, Math.PI * 1.5), glow('#22ff9a', 2.4));
    gauge.position.set(3.4, 1.7, 2.6);
    gauge.rotation.z = -Math.PI * 0.75;
    g.add(gauge);

    return (t) => {
      cloud.position.y = 7.2 + Math.sin(t * 0.9) * 0.25;
      shield.rotation.y = t * 0.4;
      beam.material.opacity = 0.22 + Math.sin(t * 3) * 0.05;
      sat.position.set(Math.cos(t * 0.6) * 5.5, 6.5 + Math.sin(t * 0.6) * 1.2, Math.sin(t * 0.6) * 5.5);
      sat.rotation.y = -t * 0.6;
      gauge.rotation.z = -Math.PI * 0.75 + Math.sin(t * 0.8) * 0.15;
    };
  },

  // ── E-COMMERCE ─────────────────────────────────────────────
  ecommerce(g, color) {
    // Tienda
    g.add(box(5.6, 3.4, 3.4, solid('#0d1428', 0.75, 0.35), 0, 1.7, -3.6));
    const front = box(5.0, 2.2, 0.05, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.5, 1.9) }), 0, 1.5, -1.87);
    g.add(front);
    // Toldo a rayas
    for (let i = 0; i < 8; i++) {
      const s = box(0.7, 0.12, 1.5, glow(i % 2 ? COLORS.violet : COLORS.cyan, 2.1), -2.45 + i * 0.7, 3.2, -1.3);
      s.rotation.x = 0.35;
      g.add(s);
    }
    const sign = textSprite([{ text: 'TIENDA ONLINE', size: 56, gradient: true, weight: 800 }], { width: 640, height: 130, scale: 1.1, pill: false });
    sign.position.set(0, 4.5, -1.8);
    g.add(sign);

    // Carrito
    const cart = new THREE.Group();
    const wire = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.4), wireframe: true });
    cart.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), wire));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 20, Math.PI), glow(COLORS.violet, 3));
    handle.position.set(-0.95, 0.6, 0);
    handle.rotation.z = Math.PI / 2;
    cart.add(handle);
    [-0.55, 0.55].forEach((x) => {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 6, 16), glow(COLORS.cyan, 3));
      w.position.set(x, -0.6, 0.45);
      cart.add(w);
      const w2 = w.clone();
      w2.position.z = -0.45;
      cart.add(w2);
    });
    cart.position.set(0, 1.5, 2.2);
    g.add(cart);

    // Productos flotantes
    const items = [];
    for (let i = 0; i < 4; i++) {
      const it = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), solid(['#1b2548', '#2a1b58', '#10305a', '#1b3a58'][i], 0.6, 0.35, { emissive: i % 2 ? '#3b1a8a' : '#0a4a6a' }));
      it.add(new THREE.LineSegments(new THREE.EdgesGeometry(it.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.4) })));
      g.add(it);
      items.push(it);
    }
    return (t) => {
      cart.rotation.y = Math.sin(t * 0.6) * 0.5;
      cart.position.y = 1.5 + Math.sin(t * 1.4) * 0.12;
      items.forEach((it, i) => {
        const a = t * 0.9 + (i / items.length) * Math.PI * 2;
        it.position.set(Math.cos(a) * 2.2, 2 + Math.sin(a * 1.5) * 0.4, 2.2 + Math.sin(a) * 1.3);
        it.rotation.set(t * 0.7, t * 1.1, 0);
      });
    };
  },

  // ── INTELIGENCIA ARTIFICIAL ────────────────────────────────
  ai(g, color) {
    // Robot asistente
    const robot = new THREE.Group();
    const white = solid('#c9d6f2', 0.4, 0.3, { emissive: '#1a2a55', emissiveIntensity: 0.6 });
    robot.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.65, 0.9, 6, 16), white));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 18), white);
    head.position.y = 1.55;
    robot.add(head);
    const visor = box(0.85, 0.28, 0.12, glow(COLORS.cyan, 3), 0, 1.58, 0.52);
    robot.add(visor);
    [-0.2, 0.2].forEach((x) => robot.add(box(0.1, 0.1, 0.05, glow('#ffffff', 3), x, 1.6, 0.59)));
    const antenna = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glow(COLORS.violet, 3.5));
    antenna.position.y = 2.3;
    robot.add(antenna);
    robot.add(box(0.05, 0.3, 0.05, solid('#c9d6f2'), 0, 2.15, 0));
    robot.position.set(0, 3, -0.8);
    g.add(robot);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 8, 64), glow(color, 2.8));
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.3, -0.8);
    g.add(halo);
    const holo = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 2.4, 28, 1, true), glowAdd(color, 1.3, 0.14));
    holo.position.set(0, 1.4, -0.8);
    g.add(holo);

    // Burbujas de chat
    const bubbleTex = (txt, you) =>
      canvasTexture((c, w, h) => {
        c.fillStyle = you ? 'rgba(139,92,246,.92)' : 'rgba(6,14,40,.92)';
        roundRect(c, 8, 8, w - 16, h - 16, 34);
        c.fill();
        c.strokeStyle = you ? '#c4b5fd' : '#00f0ff';
        c.lineWidth = 5;
        c.stroke();
        c.fillStyle = '#e6f1ff';
        c.font = '600 44px "Segoe UI", sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(txt, w / 2, h / 2);
      }, 512, 160);
    const bubbles = [
      ['¿Cómo puedo ayudarte?', false, -3.4, 4.4, 1.2],
      ['Quiero reservar una cita', true, 3.4, 3.4, 1.8],
      ['¡Hecho! Te lo confirmo ✓', false, 3.2, 5.4, -2.6],
    ].map(([txt, you, x, y, z]) => {
      const b = new THREE.Mesh(
        new THREE.PlaneGeometry(2.9, 0.9),
        new THREE.MeshBasicMaterial({ map: bubbleTex(txt, you), transparent: true, side: THREE.DoubleSide, color: new THREE.Color(1.3, 1.3, 1.3) })
      );
      b.position.set(x, y, z);
      g.add(b);
      return b;
    });

    // Red neuronal
    const rnd = mulberry32(21);
    const nodes = Array.from({ length: 16 }, () => new THREE.Vector3((rnd() - 0.5) * 5, 5.6 + rnd() * 2.2, -3 + (rnd() - 0.5) * 3));
    const net = new THREE.Group();
    nodes.forEach((p) => {
      const n = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(COLORS.cyan, 3));
      n.position.copy(p);
      net.add(n);
    });
    const pts = [];
    nodes.forEach((a, i) => nodes.forEach((b, j) => i < j && a.distanceTo(b) < 2.4 && pts.push(a, b)));
    net.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: new THREE.Color(COLORS.violet).multiplyScalar(1.8) })));
    g.add(net);

    return (t) => {
      robot.position.y = 3 + Math.sin(t * 1.3) * 0.2;
      robot.rotation.y = Math.sin(t * 0.7) * 0.4;
      antenna.scale.setScalar(1 + Math.sin(t * 5) * 0.25);
      halo.rotation.z = t * 0.6;
      net.rotation.y = Math.sin(t * 0.3) * 0.3;
      bubbles.forEach((b, i) => {
        b.position.y += Math.sin(t * 1.2 + i * 2) * 0.002;
        b.lookAt(g.localToWorld(new THREE.Vector3(0, b.position.y, 14)));
      });
    };
  },
};
