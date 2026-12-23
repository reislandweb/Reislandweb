import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

// DEMO 2 · APP WEB & SAAS: mini panel de métricas interactivo.

// Datos de ejemplo generados con una semilla fija (siempre iguales)
function series(seed, n, base, spread) {
  let s = seed;
  return Array.from({ length: n }, (_, i) => {
    s = (s * 9301 + 49297) % 233280;
    return Math.round(base * (0.7 + (i / n) * 0.5) + (s / 233280) * spread);
  });
}
const RANGES = {
  '7d': { label: '7 días', n: 7, unit: 'Día' },
  '30d': { label: '30 días', n: 12, unit: 'Sem.' },
  '12m': { label: '12 meses', n: 12, unit: 'Mes' },
};
const METRICS = {
  revenue: { label: 'Ingresos', suffix: ' €', base: { '7d': 1200, '30d': 5200, '12m': 18000 }, spread: { '7d': 500, '30d': 1800, '12m': 6000 }, seed: 3 },
  users: { label: 'Usuarios', suffix: '', base: { '7d': 240, '30d': 900, '12m': 3200 }, spread: { '7d': 120, '30d': 360, '12m': 900 }, seed: 11 },
  orders: { label: 'Pedidos', suffix: '', base: { '7d': 38, '30d': 150, '12m': 520 }, spread: { '7d': 22, '30d': 60, '12m': 160 }, seed: 29 },
};

const fmt = (n, d = 0) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

function Counter({ value, suffix = '', decimals = 0 }) {
  const ref = useRef(null);
  const last = useRef(0);
  useEffect(() => {
    const o = { v: last.current };
    const tween = gsap.to(o, {
      v: value,
      duration: 0.9,
      ease: 'power2.out',
      onUpdate: () => {
        last.current = o.v;
        if (ref.current) ref.current.textContent = fmt(o.v, decimals) + suffix;
      },
    });
    return () => tween.kill();
  }, [value]);
  return <span ref={ref}>0{suffix}</span>;
}

export default function SaasDemo() {
  const [range, setRange] = useState('7d');
  const [metric, setMetric] = useState('revenue');
  const [hover, setHover] = useState(null);
  const chartRef = useRef(null);

  const r = RANGES[range];
  const m = METRICS[metric];
  const data = series(m.seed, r.n, m.base[range], m.spread[range]);
  const max = Math.max(...data);
  const total = data.reduce((a, b) => a + b, 0);

  const kpis = Object.entries(METRICS).map(([k, mm]) => ({
    key: k,
    label: mm.label,
    value: series(mm.seed, r.n, mm.base[range], mm.spread[range]).reduce((a, b) => a + b, 0),
    suffix: mm.suffix,
  }));
  const conversion = 2.4 + (range === '7d' ? 0.3 : range === '30d' ? 0.9 : 1.6);

  // Las barras "crecen" cada vez que cambia el rango o la métrica
  useEffect(() => {
    const bars = chartRef.current?.querySelectorAll('.bars i');
    if (bars?.length) gsap.fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: 0.6, stagger: 0.04, ease: 'back.out(1.4)', transformOrigin: 'bottom' });
  }, [range, metric]);

  return (
    <div className="demo demo--saas" ref={chartRef}>
      <div className="demo__row demo__row--between">
        <div className="seg">
          {Object.entries(RANGES).map(([k, v]) => (
            <button key={k} className={range === k ? 'is-on' : ''} onClick={() => setRange(k)}>
              {v.label}
            </button>
          ))}
        </div>
        <span className="demo__tag">● En vivo</span>
      </div>

      <div className="kpis">
        {kpis.map((k) => (
          <button key={k.key} className={`kpi${metric === k.key ? ' is-on' : ''}`} onClick={() => setMetric(k.key)}>
            <small>{k.label}</small>
            <b>
              <Counter value={k.value} suffix={k.suffix} />
            </b>
          </button>
        ))}
        <div className="kpi kpi--static">
          <small>Conversión</small>
          <b>
            <Counter value={conversion} suffix=" %" decimals={1} />
          </b>
        </div>
      </div>

      <div className="chart">
        <div className="chart__head">
          <span>{m.label}</span>
          <span className="chart__read">
            {hover !== null ? `${r.unit} ${hover + 1}: ${fmt(data[hover])}${m.suffix}` : `Total: ${fmt(total)}${m.suffix}`}
          </span>
        </div>
        <div className="bars" onMouseLeave={() => setHover(null)}>
          {data.map((v, i) => (
            <div key={i} className={`bar${hover === i ? ' is-hover' : ''}`} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
              <i style={{ height: `${(v / max) * 100}%` }} />
              <span>{i + 1}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="demo__hint">Cambia el rango, elige una métrica y pasa el ratón por las barras</p>
    </div>
  );
}
