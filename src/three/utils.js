import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────
// Utilidades compartidas por todos los módulos 3D.
// ─────────────────────────────────────────────────────────────

/** Generador pseudoaleatorio con semilla: la ciudad sale igual siempre. */
export function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Material "luminoso" para LEDs. Multiplicamos el color por una intensidad > 1
 * para que supere el umbral del UnrealBloomPass y brille.
 */
export const glow = (color, intensity = 2.2) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) });

/** Luz volumétrica falsa (haces, halos): aditivo y semitransparente. */
export const glowAdd = (color, intensity = 1.5, opacity = 0.5) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(intensity),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

/** Material sólido oscuro/metálico para estructuras. */
export const solid = (color = '#121a30', metalness = 0.55, roughness = 0.4, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

/** Punto en el plano XZ a partir de ángulo (grados) y radio. */
export const polar = (angleDeg, radius, y = 0) => {
  const a = THREE.MathUtils.degToRad(angleDeg);
  return new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius);
};

/** Diferencia angular más corta entre dos ángulos en radianes. */
export const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Crea una textura a partir de un canvas 2D. `draw(ctx, w, h)` pinta en él. */
export function canvasTexture(draw, w = 512, h = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Textura de circuitos (cian + violeta) usada como emisiva en suelos. */
export function createCircuitTexture(size = 1024, seed = 7) {
  const rnd = mulberry32(seed);
  const tex = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'round';
    // anillos concéntricos
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0,240,255,0.5)';
    [0.16, 0.3, 0.48, 0.68, 0.92].forEach((r) => {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, (r * w) / 2, 0, Math.PI * 2);
      ctx.stroke();
    });
    // trazas ortogonales aleatorias
    for (let i = 0; i < 110; i++) {
      const col = rnd() > 0.5 ? '0,240,255' : '139,92,246';
      ctx.strokeStyle = `rgba(${col},${0.35 + rnd() * 0.5})`;
      ctx.lineWidth = 2 + rnd() * 2;
      let x = rnd() * w;
      let y = rnd() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      let horizontal = rnd() > 0.5;
      for (let s = 0; s < 4; s++) {
        const len = 30 + rnd() * 110;
        const dir = rnd() > 0.5 ? 1 : -1;
        if (horizontal) x += len * dir;
        else y += len * dir;
        ctx.lineTo(x, y);
        horizontal = !horizontal;
      }
      ctx.stroke();
      ctx.fillStyle = `rgb(${col})`;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, size, size);
  tex.anisotropy = 8;
  return tex;
}

/** Sprite con texto (etiquetas flotantes, logo). */
export function textSprite(lines, { width = 640, height = 160, scale = 1, border = '#00f0ff', pill = true } = {}) {
  const tex = canvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    if (pill) {
      ctx.fillStyle = 'rgba(5,8,17,0.78)';
      roundRect(ctx, 6, 6, w - 12, h - 12, 28);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = border;
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => {
      const y = h / 2 + (i - (lines.length - 1) / 2) * (l.size * 1.15);
      ctx.font = `${l.weight || 700} ${l.size}px "Segoe UI", system-ui, sans-serif`;
      if (l.gradient) {
        const g = ctx.createLinearGradient(w * 0.2, 0, w * 0.8, 0);
        g.addColorStop(0, '#00f0ff');
        g.addColorStop(1, '#8b5cf6');
        ctx.fillStyle = g;
      } else ctx.fillStyle = l.color || '#e6f1ff';
      ctx.fillText(l.text, w / 2, y);
    });
  }, width, height);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set((width / height) * scale, scale, 1);
  return sprite;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Libera geometrías, materiales y texturas de un árbol de objetos. */
export function disposeTree(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    mats.forEach((m) => {
      Object.values(m).forEach((v) => v && v.isTexture && v.dispose());
      m.dispose();
    });
  });
}

/** Carretera/puente con tiras LED en los bordes y rayas de color en el centro. */
export function createRoad(a, b, width = 4.2, colorA = '#00f0ff', colorB = '#8b5cf6') {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.Group();
  g.position.copy(a).add(b).multiplyScalar(0.5);
  g.rotation.y = Math.atan2(dir.x, dir.z); // el eje local Z sigue la carretera

  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.3, len), solid('#0a1020', 0.7, 0.35));
  deck.position.y = -0.11; // la cara superior queda en y = 0.04
  g.add(deck);

  const under = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 0.06, len), glow(colorA, 0.9));
  under.position.y = -0.3;
  g.add(under);

  const stripGeo = new THREE.BoxGeometry(0.14, 0.1, len);
  [-1, 1].forEach((side, i) => {
    const strip = new THREE.Mesh(stripGeo, glow(i ? colorB : colorA, 1.9));
    strip.position.set(side * (width / 2 - 0.12), 0.07, 0);
    g.add(strip);
  });

  const count = Math.max(2, Math.floor(len / 3.4));
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.05, 1.3), glow(colorB, 1.7), count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    dummy.position.set(0, 0.08, -len / 2 + ((i + 0.5) * len) / count);
    dummy.updateMatrix();
    dashes.setMatrixAt(i, dummy.matrix);
  }
  g.add(dashes);
  g.userData.length = len;
  return g;
}
