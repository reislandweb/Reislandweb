import * as THREE from 'three';
import { glow, solid } from './utils.js';
import { MODEL_PATHS } from './config.js';

// ─────────────────────────────────────────────────────────────
// PERSONAJE
//
// API común (procedural o .glb):
//   character.root                 → Object3D a mover/rotar (pies en y = 0, mira hacia -Z)
//   character.animate(dt, speed, run)
//        speed: velocidad real (unidades/seg), run: 0 (camina) … 1 (corre)
//   character.state                → { phase, moving } (para el balanceo de cámara)
//
// ► PARA USAR TU MODELO: guarda el archivo en  public/models/personaje.glb
//   (MODEL_PATHS.character). Se detecta solo. Si tiene animaciones cuyo nombre
//   contenga "idle", "walk" y "run" (Mixamo: "Idle", "Walking", "Running"),
//   se mezclan con un AnimationMixer según la velocidad del scroll.
// ─────────────────────────────────────────────────────────────

const HEIGHT = 1.8;
export const EYE_HEIGHT = 1.66;

export function createCharacter(glb) {
  return glb ? fromGLB(glb) : procedural();
}

// ── Versión .glb ─────────────────────────────────────────────
function fromGLB(glb) {
  const root = new THREE.Group();
  const model = glb.scene;
  root.add(model);

  // Normaliza tamaño (1.8 m) y apoya los pies en y = 0.
  const box = new THREE.Box3().setFromObject(model);
  const h = box.max.y - box.min.y || 1;
  model.scale.setScalar(HEIGHT / h);
  model.position.y = -box.min.y * model.scale.y;
  // Mixamo/Sketchfab suelen mirar a +Z; nuestro "frente" es -Z. Si tu modelo ya mira a -Z, quita esta línea.
  model.rotation.y = Math.PI;

  const mixer = new THREE.AnimationMixer(model);
  const find = (re) => glb.animations.find((a) => re.test(a.name));
  const clips = { idle: find(/idle|stand/i), walk: find(/walk/i), run: find(/run|jog/i) };
  const actions = {};
  Object.entries(clips).forEach(([key, clip]) => {
    if (!clip) return;
    actions[key] = mixer.clipAction(clip);
    actions[key].play();
    actions[key].setEffectiveWeight(0);
  });

  const state = { phase: 0, moving: 0 };
  function animate(dt, speed, run) {
    const moving = THREE.MathUtils.smoothstep(speed, 0.15, 1.2);
    state.moving = moving;
    state.phase += dt * Math.min(13, 4 + speed * 0.9);
    const w = { idle: 1 - moving, walk: moving * (1 - run), run: moving * run };
    // Si falta algún clip, su peso pasa al más parecido.
    if (!actions.run) w.walk += w.run;
    if (!actions.walk) w.idle += w.walk * (actions.run ? 0 : 1);
    if (!actions.idle) w.walk += w.idle * 0;
    Object.keys(actions).forEach((k) => actions[k].setEffectiveWeight(w[k]));
    if (actions.walk) actions.walk.timeScale = Math.max(0.6, speed / 2.4);
    if (actions.run) actions.run.timeScale = Math.max(0.8, speed / 6.5);
    mixer.update(dt);
  }

  return { root, animate, state, procedural: false };
}

// ── Versión procedural (por defecto) ─────────────────────────
function procedural() {
  const root = new THREE.Group();
  root.name = 'personaje-procedural';

  const suit = solid('#141a2e', 0.6, 0.35);
  const plate = solid('#1f2845', 0.7, 0.3);
  const cyan = () => glow('#00f0ff', 2.6);
  const violet = () => glow('#8b5cf6', 2.3);
  const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    return m;
  };

  const hips = new THREE.Group();
  hips.position.y = 0.95;
  root.add(hips);
  hips.add(box(0.36, 0.2, 0.22, plate));

  // Piernas: muslo (pivote en cadera) + espinilla (pivote en rodilla)
  const makeLeg = (side) => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.11, -0.05, 0);
    hips.add(thigh);
    thigh.add(box(0.15, 0.44, 0.16, suit, 0, -0.22, 0));
    thigh.add(box(0.02, 0.36, 0.03, cyan(), side * 0.085, -0.22, 0));
    const shin = new THREE.Group();
    shin.position.y = -0.44;
    thigh.add(shin);
    shin.add(box(0.13, 0.42, 0.14, plate, 0, -0.21, 0));
    shin.add(box(0.02, 0.3, 0.03, violet(), side * 0.075, -0.21, 0));
    shin.add(box(0.15, 0.08, 0.27, suit, 0, -0.42, -0.05));
    return { thigh, shin };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.1;
  hips.add(torso);
  torso.add(box(0.44, 0.5, 0.25, suit, 0, 0.28, 0));
  torso.add(box(0.12, 0.12, 0.02, cyan(), 0, 0.36, -0.135)); // emblema pecho
  torso.add(box(0.3, 0.36, 0.12, plate, 0, 0.3, 0.18)); // mochila
  torso.add(box(0.2, 0.03, 0.02, violet(), 0, 0.42, 0.245));

  // Brazos: hombro + codo
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 0.5, 0);
    torso.add(shoulder);
    shoulder.add(box(0.11, 0.3, 0.12, plate, 0, -0.15, 0));
    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    shoulder.add(elbow);
    elbow.add(box(0.1, 0.28, 0.11, suit, 0, -0.14, 0));
    elbow.add(box(0.02, 0.2, 0.03, cyan(), side * 0.055, -0.14, 0));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), plate);
    hand.position.y = -0.3;
    elbow.add(hand);
    return { shoulder, elbow };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Cabeza
  const head = new THREE.Group();
  head.position.y = 0.72;
  torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), suit);
  skull.scale.set(1, 1.1, 1.05);
  head.add(skull);
  head.add(box(0.2, 0.055, 0.05, cyan(), 0, 0.02, -0.115)); // visor
  head.add(box(0.03, 0.08, 0.05, violet(), -0.13, 0, 0));
  head.add(box(0.03, 0.08, 0.05, violet(), 0.13, 0, 0));

  const state = { phase: 0, moving: 0 };
  let clock = 0;

  function animate(dt, speed, run) {
    clock += dt;
    const moving = THREE.MathUtils.smoothstep(speed, 0.15, 1.2);
    state.moving = moving;
    state.phase += dt * (moving > 0.01 ? Math.min(13, 4 + speed * 0.9) : 0);
    const p = state.phase;
    const swing = THREE.MathUtils.lerp(0.55, 1.05, run) * moving;
    const s = Math.sin(p);

    legL.thigh.rotation.x = s * swing;
    legR.thigh.rotation.x = -s * swing;
    // rodilla: se dobla cuando la pierna avanza
    const knee = THREE.MathUtils.lerp(0.5, 1.5, run) * moving;
    legL.shin.rotation.x = -Math.max(0, Math.cos(p)) * knee;
    legR.shin.rotation.x = -Math.max(0, -Math.cos(p)) * knee;

    armL.shoulder.rotation.x = -s * swing * 0.9;
    armR.shoulder.rotation.x = s * swing * 0.9;
    const elbow = (0.2 + run * 0.95) * moving;
    armL.elbow.rotation.x = elbow;
    armR.elbow.rotation.x = elbow;

    hips.position.y = 0.95 + Math.abs(Math.sin(p)) * 0.05 * (1 + run) * moving;
    torso.rotation.x = -0.28 * run * moving; // inclinación al correr
    torso.rotation.y = s * 0.1 * moving; // giro de torso
    torso.scale.y = 1 + Math.sin(clock * 2) * 0.008; // respiración
    head.rotation.x = 0.28 * run * moving;
  }

  return { root, animate, state, procedural: true };
}

export { MODEL_PATHS };
