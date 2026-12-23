import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// DEMO 1 · FRONTEND & 3D WEB
// Mini escena Three.js interactiva: arrastra para girar, cambia forma, color y modo.
const SHAPES = { knot: 'Nudo', ico: 'Cristal', box: 'Cubo' };
const COLORS = { cyan: '#00f0ff', violet: '#8b5cf6', white: '#e6f1ff' };

function makeGeometry(shape) {
  if (shape === 'ico') return new THREE.IcosahedronGeometry(1.25, 1);
  if (shape === 'box') return new THREE.BoxGeometry(1.7, 1.7, 1.7, 3, 3, 3);
  return new THREE.TorusKnotGeometry(0.95, 0.3, 160, 18);
}

export default function FrontendDemo() {
  const mountRef = useRef(null);
  const api = useRef({});
  const [shape, setShape] = useState('knot');
  const [color, setColor] = useState('cyan');
  const [wire, setWire] = useState(true);
  const [speed, setSpeed] = useState(1);

  // Escena (una sola vez)
  useEffect(() => {
    const el = mountRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
    camera.position.set(0, 0, 5.2);
    scene.add(new THREE.AmbientLight('#8fb0ff', 0.9));
    const light = new THREE.DirectionalLight('#ffffff', 2.4);
    light.position.set(3, 4, 5);
    scene.add(light);
    const group = new THREE.Group();
    scene.add(group);

    const state = { mesh: null, speed: 1, drag: false, lastX: 0, lastY: 0 };

    api.current.build = (shape, color, wire) => {
      if (state.mesh) {
        group.remove(state.mesh);
        state.mesh.geometry.dispose();
        state.mesh.material.dispose();
      }
      const c = COLORS[color];
      state.mesh = new THREE.Mesh(
        makeGeometry(shape),
        new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: wire ? 0.9 : 0.2, metalness: 0.5, roughness: 0.28, wireframe: wire })
      );
      group.add(state.mesh);
    };
    api.current.setSpeed = (v) => (state.speed = v);

    const resize = () => {
      const w = el.clientWidth || 300;
      const h = el.clientHeight || 220;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const down = (e) => {
      state.drag = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    const move = (e) => {
      if (!state.drag) return;
      group.rotation.y += (e.clientX - state.lastX) * 0.012;
      group.rotation.x += (e.clientY - state.lastY) * 0.012;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
    };
    const up = () => (state.drag = false);
    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointerleave', up);

    let last = performance.now();
    renderer.setAnimationLoop(() => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!state.drag) group.rotation.y += dt * 0.6 * state.speed;
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      if (state.mesh) {
        state.mesh.geometry.dispose();
        state.mesh.material.dispose();
      }
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    api.current.build?.(shape, color, wire);
  }, [shape, color, wire]);
  useEffect(() => {
    api.current.setSpeed?.(speed);
  }, [speed]);

  return (
    <div className="demo demo--frontend">
      <div ref={mountRef} className="demo__stage" title="Arrastra para girar" />
      <p className="demo__hint">Arrastra para girar el objeto en 3D</p>
      <div className="demo__row">
        <span className="demo__label">Forma</span>
        <div className="seg">
          {Object.entries(SHAPES).map(([k, v]) => (
            <button key={k} className={shape === k ? 'is-on' : ''} onClick={() => setShape(k)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="demo__row">
        <span className="demo__label">Color</span>
        <div className="swatches">
          {Object.entries(COLORS).map(([k, v]) => (
            <button key={k} className={color === k ? 'is-on' : ''} style={{ background: v }} onClick={() => setColor(k)} aria-label={k} />
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={wire} onChange={(e) => setWire(e.target.checked)} /> Malla
        </label>
      </div>
      <div className="demo__row">
        <span className="demo__label">Velocidad</span>
        <input type="range" min="0" max="3" step="0.1" value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))} />
      </div>
    </div>
  );
}
