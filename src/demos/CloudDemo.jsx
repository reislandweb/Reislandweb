import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

// DEMO 4 · OPTIMIZACIÓN Y NUBE: comparador interactivo antes / después.
// El deslizador mezcla las métricas de una web sin optimizar con una optimizada.
const METRICS = [
  { key: 'lcp', label: 'Carga visible (LCP)', before: 5.8, after: 1.2, unit: ' s', dec: 1 },
  { key: 'size', label: 'Peso de la página', before: 4.6, after: 0.9, unit: ' MB', dec: 1 },
  { key: 'ttfb', label: 'Respuesta del servidor', before: 820, after: 90, unit: ' ms', dec: 0 },
  { key: 'score', label: 'Puntuación Lighthouse', before: 38, after: 97, unit: '', dec: 0, higherBetter: true },
];
const REGIONS = [
  { name: 'Madrid', origin: 40, cdn: 18 },
  { name: 'París', origin: 120, cdn: 22 },
  { name: 'Nueva York', origin: 420, cdn: 35 },
  { name: 'Tokio', origin: 780, cdn: 48 },
];

const lerp = (a, b, t) => a + (b - a) * t;

export default function CloudDemo() {
  const [opt, setOpt] = useState(0); // 0-100
  const [cdn, setCdn] = useState(false);
  const rootRef = useRef(null);
  const t = opt / 100;

  // Anchos de barra animados con GSAP
  useEffect(() => {
    METRICS.forEach((m) => {
      const v = lerp(m.before, m.after, t);
      const pct = m.higherBetter ? v : (v / m.before) * 100;
      gsap.to(rootRef.current.querySelector(`[data-m="${m.key}"]`), { width: `${pct}%`, duration: 0.35, overwrite: true });
    });
  }, [opt]);

  useEffect(() => {
    REGIONS.forEach((r) => {
      const v = cdn ? r.cdn : r.origin;
      gsap.to(rootRef.current.querySelector(`[data-r="${r.name}"]`), { width: `${(v / 800) * 100}%`, duration: 0.6, ease: 'power3.out', overwrite: true });
    });
  }, [cdn]);

  const grade = t < 0.34 ? 'bad' : t < 0.7 ? 'mid' : 'good';

  return (
    <div className="demo demo--cloud" ref={rootRef}>
      <div className="cloud__slider">
        <span>Sin optimizar</span>
        <input type="range" min="0" max="100" value={opt} onChange={(e) => setOpt(+e.target.value)} aria-label="Nivel de optimización" />
        <span>Optimizada</span>
      </div>

      <div className={`cloud__score cloud__score--${grade}`}>
        <b>{Math.round(lerp(38, 97, t))}</b>
        <small>Lighthouse</small>
      </div>

      <ul className="meters">
        {METRICS.filter((m) => m.key !== 'score').map((m) => (
          <li key={m.key}>
            <div>
              <span>{m.label}</span>
              <b>
                {lerp(m.before, m.after, t).toLocaleString('es-ES', { minimumFractionDigits: m.dec, maximumFractionDigits: m.dec })}
                {m.unit}
              </b>
            </div>
            <div className="meter">
              <i data-m={m.key} />
            </div>
          </li>
        ))}
      </ul>

      <div className="demo__row demo__row--between">
        <h4>Latencia por región</h4>
        <label className="check">
          <input type="checkbox" checked={cdn} onChange={(e) => setCdn(e.target.checked)} /> CDN global
        </label>
      </div>
      <ul className="meters meters--regions">
        {REGIONS.map((r) => (
          <li key={r.name}>
            <div>
              <span>{r.name}</span>
              <b>{cdn ? r.cdn : r.origin} ms</b>
            </div>
            <div className="meter">
              <i data-r={r.name} style={{ width: `${(r.origin / 800) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
