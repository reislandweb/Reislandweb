// ─────────────────────────────────────────────────────────────
// Constantes de la experiencia 3D. Toca aquí para ajustar el "feeling".
// ─────────────────────────────────────────────────────────────

export const COLORS = {
  bg: '#050811',
  bg2: '#090e1a',
  cyan: '#00f0ff',
  violet: '#8b5cf6',
  white: '#e6f1ff',
  silver: '#aab7d0',
};

// ── MODELOS .glb ─────────────────────────────────────────────
// Coloca tus archivos en /public/models/ con estos nombres.
// Si un archivo no existe, la escena usa automáticamente su versión procedural.
const base = import.meta.env.BASE_URL; // normalmente "/"
export const MODEL_PATHS = {
  character: `${base}models/personaje.glb`, // personaje (con animaciones Idle/Walk/Run si las tiene)
  core: `${base}models/nucleo.glb`, // pirámide + cerebro del centro
  islands: `${base}models/islas.glb`, // nodos llamados isla_frontend, isla_saas, isla_api, isla_cloud, isla_ecommerce, isla_ai
};

// ── CALLE DE ENTRADA ─────────────────────────────────────────
export const STREET = {
  zStart: 72, // donde aparece el personaje
  zEnd: 11, // donde se detiene, junto a la plaza central
  get length() {
    return this.zStart - this.zEnd;
  },
  width: 5.4,
};

// ── MUNDO ────────────────────────────────────────────────────
export const WORLD = {
  platformRadius: 21, // plataforma central (ciudad)
  plazaRadius: 8.5, // plaza interior donde está el núcleo
  islandRadius: 40, // distancia núcleo → centro de cada isla
  islandSize: 8, // radio de cada isla
  landingOffset: 5.2, // el personaje se para a esta distancia (hacia el núcleo) del centro de la isla
};

// ── MOVIMIENTO CON SCROLL ────────────────────────────────────
export const MOVE = {
  wheel: 0.009, // unidades de mundo por píxel de rueda
  touch: 0.035, // unidades de mundo por píxel de dedo
  key: 4, // unidades por pulsación de tecla
  follow: 2.6, // lo rápido que el personaje "alcanza" al objetivo del scroll
  maxSpeed: 10.5, // velocidad máxima (unidades/seg)
  skipSpeed: 24, // velocidad al saltar la intro
  runThreshold: [4.2, 6.8], // rango (u/s) en el que se pasa de caminar a correr
  runPathSpeed: 7, // velocidad media cuando corre hacia una isla
};
