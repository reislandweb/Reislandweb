import * as THREE from 'three';
import gsap from 'gsap';
import { COLORS, MODEL_PATHS, MOVE, STREET, WORLD } from './config.js';
import { createLoadManager, loadGLB } from './assetLoader.js';
import { createPipeline } from './postprocessing.js';
import { createCharacter, EYE_HEIGHT } from './character.js';
import { buildWorld } from './world.js';
import { buildCore } from './core.js';
import { buildIslands } from './islands.js';
import { angleDelta, createCircuitTexture, disposeTree, polar } from './utils.js';

// ─────────────────────────────────────────────────────────────
// CONTROLADOR DE LA EXPERIENCIA (JS puro, sin React).
//
// Es el "director": crea renderer, escena, bloom, personaje, mundo…
// y maneja la CÁMARA con GSAP. React solo le da órdenes:
//   beginStreet() · enterHub() · goToService(id) · returnToCore()
//
// Modos de cámara:
//   street  → tercera persona → primera persona según el avance
//   hub     → vista aérea del ecosistema (elegir servicio)
//   chase   → cámara siguiendo al personaje mientras corre
//   section → vista de la isla elegida (junto al panel de demo)
// Al cambiar de modo se hace una mezcla suave (GSAP) entre la pose
// anterior y la nueva.
// ─────────────────────────────────────────────────────────────

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const wait = (s) => new Promise((r) => gsap.delayedCall(s, r));
const smooth = THREE.MathUtils.smoothstep;

export class ExperienceController {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.cb = callbacks;
    this.disposed = false;

    this.mode = 'street';
    this.size = { w: 1, h: 1, pr: 1 };

    // cámara
    this.camPos = new THREE.Vector3(0, 20, 100);
    this.camLook = new THREE.Vector3(0, 1, 60);
    this.fromPos = new THREE.Vector3();
    this.fromLook = new THREE.Vector3();
    this.blend = { t: 1 };
    this.fov = 55;
    this.intro = { v: 1 }; // 1 = cámara alta y lejana, 0 = posición normal
    this.viewShift = { v: 0 };
    this.hideBody = false;

    // calle (scroll)
    this.street = { dist: 0, target: 0, speed: 0, vmax: MOVE.maxSpeed, active: false, arrived: false };
    this.inputBlocked = false;
    this.gait = 'idle';

    // carrera hacia una isla
    this.run = { t: 0, curve: null, active: false };
    this.chaseDir = new THREE.Vector3(0, 0, -1);
    this.activeIsland = null;
    this.runSpeed = 0;
    this.lastPos = new THREE.Vector3();

    // picking
    this.pickEnabled = false;
    this.hoveredId = null;
    this.markerFade = { v: 0 };
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.time = { last: 0, elapsed: 0 }; // reloj propio (THREE.Clock está obsoleto)

    this.tmp = {
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      c: new THREE.Vector3(),
      d: new THREE.Vector3(),
      e: new THREE.Vector3(),
      f: new THREE.Vector3(),
    };
  }

  // ═══════════════════════════════════════════════════════════
  // CARGA REAL (progreso → Preloader)
  // ═══════════════════════════════════════════════════════════
  async init(report) {
    const check = () => {
      if (this.disposed) throw new Error('disposed');
    };
    const step = async (label, from, to, fn) => {
      report(from, label);
      await fn((f) => report(from + (to - from) * f, label));
      report(to, label);
      await nextFrame(); // deja que React pinte el progreso
      check();
    };

    // 1 · Motor gráfico
    await step('Iniciando motor gráfico', 0, 10, async () => {
      this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.0;
      this.container.appendChild(this.renderer.domElement);
      this.canvas = this.renderer.domElement;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 900);
      const { w, h } = this._measure();
      this.pipeline = createPipeline(this.renderer, this.scene, this.camera, w, h, this.size.pr);
      this.renderer.setPixelRatio(this.size.pr);
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      if (document.fonts?.ready) await document.fonts.ready;
    });

    // 2 · Modelos .glb (opcionales) con LoadingManager
    const models = { character: null, core: null, islands: null };
    await step('Cargando modelos 3D', 10, 40, async (p) => {
      const manager = createLoadManager();
      const keys = Object.keys(models);
      for (let i = 0; i < keys.length; i++) {
        models[keys[i]] = await loadGLB(MODEL_PATHS[keys[i]], manager);
        p((i + 1) / keys.length);
        check();
      }
    });
    this.models = models;

    // 3 · Texturas procedurales
    let circuit;
    await step('Generando texturas', 40, 50, async () => {
      circuit = createCircuitTexture(1024);
      circuit.wrapS = circuit.wrapT = THREE.ClampToEdgeWrapping;
    });
    const assets = { circuit, models };

    // 4 · Ciudad y calles
    await step('Construyendo la ciudad', 50, 68, async () => {
      this.world = buildWorld(this.scene);
    });

    // 5 · Núcleo
    await step('Levantando el núcleo', 68, 80, async () => {
      this.core = buildCore(this.scene, assets);
    });

    // 6 · Islas
    await step('Creando las 6 islas', 80, 90, async () => {
      this.islandSet = buildIslands(this.scene, assets);
    });

    // 7 · Personaje
    await step('Despertando al personaje', 90, 94, async () => {
      this.character = createCharacter(models.character);
      this.character.root.position.set(0, 0, STREET.zStart);
      this.scene.add(this.character.root);
    });

    // 8 · Shaders
    await step('Compilando shaders', 94, 100, async () => {
      this._updateCamera(0.016, 0);
      try {
        await this.renderer.compileAsync(this.scene, this.camera);
      } catch {
        this.renderer.compile(this.scene, this.camera);
      }
      this.pipeline.render();
    });

    this._bindEvents();
    this.start();
  }

  // ═══════════════════════════════════════════════════════════
  // BUCLE DE RENDER
  // ═══════════════════════════════════════════════════════════
  start() {
    this.time.last = performance.now();
    this.renderer.setAnimationLoop(() => this._frame());
  }

  _frame() {
    const now = performance.now();
    const dt = Math.min((now - this.time.last) / 1000, 0.05);
    this.time.last = now;
    this.time.elapsed += dt;
    const t = this.time.elapsed;

    this._updateStreet(dt);
    this._updateRun(dt);
    this._updateCamera(dt, t);

    this.world.update(t, dt);
    this.core.update(t, dt);
    this.islandSet.update(t, dt);
    this.islandSet.islands.forEach((isl) => isl.marker.update(t, this.markerFade.v, this.hoveredId === isl.service.id));

    this.pipeline.render();
  }

  // ═══════════════════════════════════════════════════════════
  // FASE 2 · CALLE: scroll → avance, caminar/correr
  // ═══════════════════════════════════════════════════════════
  beginStreet() {
    if (this.street.active) return;
    this.street.active = true;
    this.mode = 'street';
    gsap.fromTo(this.intro, { v: 1 }, { v: 0, duration: 2.6, ease: 'power3.out' });
  }

  _addInput(units) {
    // Solo se avanza (scroll hacia abajo). El scroll hacia arriba se ignora.
    if (units <= 0) return;
    if (!this.street.active || this.street.arrived || this.inputBlocked || this.mode !== 'street') return;
    this.street.target = Math.min(STREET.length, this.street.target + units);
  }

  skipIntro() {
    if (!this.street.active || this.street.arrived) return;
    this.street.vmax = MOVE.skipSpeed;
    this.street.target = STREET.length;
  }

  _updateStreet(dt) {
    const s = this.street;
    const root = this.character.root;

    if (this.mode === 'street') {
      const v = THREE.MathUtils.clamp((s.target - s.dist) * MOVE.follow, 0, s.vmax);
      s.dist += v * dt;
      s.speed += (v - s.speed) * Math.min(1, dt * 6);
      if (s.dist > STREET.length - 0.02) s.dist = STREET.length;
      root.position.set(0, 0, STREET.zStart - s.dist);

      const run = smooth(s.speed, MOVE.runThreshold[0], MOVE.runThreshold[1]);
      this.character.animate(dt, s.speed, run);
      this._setGait(s.speed < 0.3 ? 'idle' : run > 0.5 ? 'run' : 'walk');
      this.cb.onStreetProgress?.(s.dist / STREET.length);

      if (!s.arrived && s.dist >= STREET.length && s.speed < 0.8) {
        s.arrived = true;
        this._setGait('idle');
        this.cb.onArrive?.();
      }
    } else if (!this.run.active) {
      // en el hub o en una sección el personaje queda en idle
      s.speed *= 0.9;
      this.character.animate(dt, 0, 0);
    }
  }

  _setGait(g) {
    if (g === this.gait) return;
    this.gait = g;
    this.cb.onGait?.(g);
  }

  // ═══════════════════════════════════════════════════════════
  // CÁMARA
  // ═══════════════════════════════════════════════════════════
  setMode(mode, duration = 1.6) {
    // Si salimos de la primera persona, ocultamos el cuerpo un instante para no atravesarlo.
    this.fromPos.copy(this.camPos);
    this.fromLook.copy(this.camLook);
    this.mode = mode;
    this.blend.t = 0;
    gsap.killTweensOf(this.blend);
    gsap.to(this.blend, { t: 1, duration, ease: 'power2.inOut' });
  }

  _updateCamera(dt, t) {
    const { a: pos, b: look } = this.tmp;
    let fovTarget = 55;
    let hide = false;

    if (this.mode === 'street') {
      const p = this.street.dist / STREET.length;
      const fp = smooth(p, 0.28, 0.8); // 0 = tercera persona, 1 = primera persona
      const c = this.character.root.position;
      const bob = Math.sin(this.character.state.phase * 2) * 0.035 * this.character.state.moving * fp;

      // tercera persona: detrás y arriba del personaje
      const tpPos = this.tmp.c.set(c.x, 2.4, c.z + 6.4);
      const tpLook = this.tmp.d.set(c.x, 1.3, c.z - 4);
      // primera persona: desde los ojos, mirando al núcleo
      const fpPos = this.tmp.e.set(c.x, EYE_HEIGHT + bob, c.z - 0.12);
      const fpLook = this.tmp.f.set(0, 4.6, 0);

      pos.copy(tpPos).lerp(fpPos, fp);
      look.copy(tpLook).lerp(fpLook, fp);
      pos.y += 18 * this.intro.v;
      pos.z += 24 * this.intro.v;

      hide = fp > 0.93;
      this.hideBody = hide;
      fovTarget = 55 + THREE.MathUtils.clamp((this.street.speed - 3) / 6, 0, 1) * 9;
    } else if (this.mode === 'hub') {
      const k = THREE.MathUtils.clamp(1.75 / this.camera.aspect, 1, 2.1);
      look.set(0, 1, 2);
      pos.set(Math.sin(t * 0.18) * 4, 40 * k, 64 * k);
      fovTarget = this.camera.aspect < 1 ? 62 : 52;
    } else if (this.mode === 'chase') {
      const c = this.character.root.position;
      pos.copy(c).addScaledVector(this.chaseDir, -6.5);
      pos.y = 3.6;
      look.copy(c).addScaledVector(this.chaseDir, 5);
      look.y = 1.3;
      fovTarget = 58 + THREE.MathUtils.clamp(this.runSpeed / 12, 0, 1) * 8;
    } else if (this.mode === 'section' && this.activeIsland) {
      pos.copy(this.activeIsland.sectionPos);
      pos.x += Math.sin(t * 0.3) * 0.6;
      pos.y += Math.sin(t * 0.4) * 0.3;
      look.copy(this.activeIsland.sectionLook);
      fovTarget = 50;
    }

    // mezcla suave entre la pose anterior y la nueva
    const k = this.blend.t;
    this.camPos.lerpVectors(this.fromPos, pos, k);
    this.camLook.lerpVectors(this.fromLook, look, k);
    if (k >= 1) {
      this.camPos.copy(pos);
      this.camLook.copy(look);
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.fov += (fovTarget - this.fov) * Math.min(1, dt * 3);
    this.camera.fov = this.fov;
    this._applyViewOffset();

    // Visibilidad del personaje: oculto solo en primera persona
    const justLeftFP = this._leftFirstPerson && this.blend.t < 0.25;
    this.character.root.visible = !(hide || justLeftFP);
  }

  /** Desplaza el encuadre para que la escena quede a un lado del panel. */
  _applyViewOffset() {
    const { w, h } = this.size;
    const amount = this.viewShift.v;
    if (amount > 0.001) {
      const desktop = w > 900;
      this.camera.setViewOffset(w, h, desktop ? w * 0.2 * amount : 0, desktop ? 0 : h * 0.22 * amount, w, h);
    } else if (this.camera.view?.enabled) {
      this.camera.clearViewOffset();
    } else {
      this.camera.updateProjectionMatrix();
    }
  }

  // ═══════════════════════════════════════════════════════════
  // FASE 3 · HUB (núcleo): vista aérea + marcadores clicables
  // ═══════════════════════════════════════════════════════════
  enterHub() {
    if (this.mode === 'hub') return;
    this._leftFirstPerson = this.hideBody;
    if (this._leftFirstPerson) gsap.delayedCall(0.8, () => (this._leftFirstPerson = false));
    this.setMode('hub', 2.6);
    gsap.to(this.viewShift, { v: 0, duration: 1.2, ease: 'power2.inOut' });
    gsap.to(this.markerFade, { v: 1, duration: 1.2, delay: 1.4 });
    this.pickEnabled = true;
  }

  setHover(id) {
    if (this.hoveredId === id) return;
    this.hoveredId = id;
    if (this.canvas) this.canvas.style.cursor = id ? 'pointer' : 'default';
    this.cb.onHover?.(id);
  }

  _pick(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.islandSet.hitMeshes, false)[0];
    return hit ? hit.object.userData.serviceId : null;
  }

  // ═══════════════════════════════════════════════════════════
  // FASE 4 · Correr a una isla, sección y volver
  // ═══════════════════════════════════════════════════════════
  /** Camino núcleo → isla (puntos). Rodea la pieza central por la plaza. */
  _buildPath(isl) {
    const start = this.character.root.position.clone();
    const startAngle = Math.atan2(start.z, start.x);
    const endAngle = THREE.MathUtils.degToRad(isl.service.angle);
    // el personaje parte de la calle (90°): recorremos el arco más corto por la plaza
    const delta = angleDelta(startAngle, endAngle);
    const pts = [start, polar(THREE.MathUtils.radToDeg(startAngle), WORLD.plazaRadius + 1.2)];
    [1 / 3, 2 / 3].forEach((f) => pts.push(polar(THREE.MathUtils.radToDeg(startAngle + delta * f), WORLD.plazaRadius + 1.2)));
    pts.push(polar(isl.service.angle, WORLD.platformRadius - 2));
    pts.push(polar(isl.service.angle, WORLD.islandRadius - WORLD.islandSize - 1));
    pts.push(isl.landing.clone());
    return pts;
  }

  _runPath(points, speed = MOVE.runPathSpeed) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const duration = Math.max(2, curve.getLength() / speed);
    this.run = { t: 0, curve, active: true };
    this.lastPos.copy(points[0]);
    return new Promise((resolve) => {
      gsap.to(this.run, {
        t: 1,
        duration,
        ease: 'sine.inOut',
        onComplete: () => {
          this.run.active = false;
          resolve();
        },
      });
    });
  }

  _updateRun(dt) {
    if (!this.run.active) return;
    const root = this.character.root;
    const { curve, t } = this.run;
    const p = curve.getPointAt(Math.min(1, t));
    const tangent = curve.getTangentAt(Math.min(1, t));
    root.position.copy(p);
    // orientación hacia la dirección de avance
    const target = Math.atan2(-tangent.x, -tangent.z);
    root.rotation.y += angleDelta(root.rotation.y, target) * Math.min(1, dt * 8);
    this.chaseDir.lerp(this.tmp.c.set(tangent.x, 0, tangent.z), Math.min(1, dt * 3)).normalize();

    const speed = dt > 0 ? p.distanceTo(this.lastPos) / dt : 0;
    this.lastPos.copy(p);
    this.runSpeed += (speed - this.runSpeed) * Math.min(1, dt * 8);
    this.character.animate(dt, this.runSpeed, 1); // siempre CORRE
  }

  _faceAngle(target, duration = 0.6) {
    const r = this.character.root.rotation;
    return gsap.to(r, { y: r.y + angleDelta(r.y, target), duration, ease: 'power2.inOut' });
  }

  async goToService(id) {
    const isl = this.islandSet.islands.get(id);
    if (!isl) return;
    this.activeIsland = isl;
    this.pickEnabled = false;
    this.setHover(null);
    gsap.to(this.markerFade, { v: 0, duration: 0.5 });

    this.chaseDir.set(0, 0, -1);
    this.setMode('chase', 1.4);
    await this._runPath(this._buildPath(isl));

    // llegada: mira hacia el centro de la isla y la cámara pasa a la vista de sección
    this._faceAngle(Math.atan2(-isl.dir.x, -isl.dir.z), 0.5);
    this.setMode('section', 2.2);
    gsap.to(this.viewShift, { v: 1, duration: 2.2, ease: 'power2.inOut' });
    await wait(1.5);
  }

  async returnToCore() {
    const isl = this.activeIsland;
    if (!isl) return;
    gsap.to(this.viewShift, { v: 0, duration: 1.3, ease: 'power2.inOut' });
    const path = this._buildPathFromHub(isl).reverse();
    this.chaseDir.copy(isl.dir).negate();
    this.setMode('chase', 1.3);
    await this._runPath(path);
    await this._faceAngle(0, 0.6); // vuelve a mirar al núcleo (-Z)
    this.activeIsland = null;
  }

  /** El camino de ida siempre sale del punto de la calle junto a la plaza. */
  _buildPathFromHub(isl) {
    const saved = this.character.root.position.clone();
    this.character.root.position.set(0, 0, STREET.zEnd);
    const path = this._buildPath(isl);
    this.character.root.position.copy(saved);
    return path;
  }

  // ═══════════════════════════════════════════════════════════
  // ENTRADA (scroll / táctil / teclado / ratón) Y RESIZE
  // ═══════════════════════════════════════════════════════════
  _bindEvents() {
    this._onWheel = (e) => {
      if (this.mode !== 'street' || !this.street.active || this.inputBlocked) return;
      e.preventDefault();
      const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      this._addInput(px * MOVE.wheel);
    };
    this._onTouchStart = (e) => (this._touchY = e.touches[0].clientY);
    this._onTouchMove = (e) => {
      if (this.mode !== 'street' || !this.street.active || this.inputBlocked) return;
      e.preventDefault();
      const y = e.touches[0].clientY;
      this._addInput((this._touchY - y) * MOVE.touch);
      this._touchY = y;
    };
    this._onKey = (e) => {
      if (this.inputBlocked || e.target.closest?.('input, textarea, button')) return;
      if (['ArrowDown', 'PageDown', ' ', 'ArrowUp'].includes(e.key)) {
        if (e.key !== 'ArrowUp') this._addInput(MOVE.key);
        if (this.mode === 'street') e.preventDefault();
      }
    };
    this._onMove = (e) => {
      if (!this.pickEnabled || this.inputBlocked) return;
      this.setHover(this._pick(e));
    };
    this._onClick = (e) => {
      if (!this.pickEnabled || this.inputBlocked) return;
      const id = this._pick(e);
      if (id) this.cb.onSelect?.(id);
    };

    window.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('touchstart', this._onTouchStart, { passive: true });
    window.addEventListener('touchmove', this._onTouchMove, { passive: false });
    window.addEventListener('keydown', this._onKey);
    this.canvas.addEventListener('pointermove', this._onMove);
    this.canvas.addEventListener('click', this._onClick);

    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this.container);
  }

  _measure() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const pr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.size = { w, h, pr };
    return this.size;
  }

  _resize() {
    if (this.disposed || !this.renderer) return;
    const { w, h, pr } = this._measure();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h);
    this.pipeline.setSize(w, h, pr);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setInputBlocked(blocked) {
    this.inputBlocked = blocked;
  }

  // ═══════════════════════════════════════════════════════════
  dispose() {
    this.disposed = true;
    if (this.renderer) this.renderer.setAnimationLoop(null);
    window.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('touchstart', this._onTouchStart);
    window.removeEventListener('touchmove', this._onTouchMove);
    window.removeEventListener('keydown', this._onKey);
    this.canvas?.removeEventListener('pointermove', this._onMove);
    this.canvas?.removeEventListener('click', this._onClick);
    this._ro?.disconnect();
    gsap.killTweensOf([this.blend, this.intro, this.viewShift, this.markerFade, this.run]);
    if (this.scene) disposeTree(this.scene);
    this.pipeline?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.canvas.remove();
    }
  }
}

export { COLORS };
