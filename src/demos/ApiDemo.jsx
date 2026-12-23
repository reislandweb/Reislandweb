import { useEffect, useRef, useState } from 'react';

// DEMO 3 · API & BACKEND: simulador de endpoint con respuesta JSON.
// Todo es local (no hay servidor real): cada "handler" imita lo que haría tu backend.

const ENDPOINTS = [
  {
    id: 'products',
    method: 'GET',
    path: '/api/productos?limit=2',
    handler: () => ({
      status: 200,
      data: {
        ok: true,
        total: 2,
        items: [
          { id: 1, nombre: 'Camiseta Neon', precio: 29.9, stock: 14 },
          { id: 2, nombre: 'Gorra Pixel', precio: 24.5, stock: 0 },
        ],
      },
    }),
  },
  {
    id: 'user',
    method: 'GET',
    path: '/api/usuarios/42',
    handler: () => ({ status: 200, data: { id: 42, nombre: 'Lucía Fernández', plan: 'pro', pedidos: 12, creado: '2026-03-14' } }),
  },
  {
    id: 'order',
    method: 'POST',
    path: '/api/pedidos',
    body: '{\n  "producto": 1,\n  "cantidad": 2\n}',
    handler: (raw) => {
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return { status: 400, data: { ok: false, error: 'JSON no válido', detalle: 'Revisa comas y comillas del cuerpo' } };
      }
      if (!body.producto || !body.cantidad) {
        return { status: 422, data: { ok: false, error: 'Faltan campos', requeridos: ['producto', 'cantidad'] } };
      }
      return {
        status: 201,
        data: { ok: true, pedido: { id: 'PED-' + (1000 + Math.floor(Math.random() * 9000)), producto: body.producto, cantidad: body.cantidad, total: +(body.cantidad * 29.9).toFixed(2), estado: 'pendiente' } },
      };
    },
  },
  {
    id: 'admin',
    method: 'GET',
    path: '/api/admin/informes',
    handler: () => ({ status: 401, data: { ok: false, error: 'No autorizado', mensaje: 'Falta el token Bearer en la cabecera Authorization' } }),
  },
];

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Colorea el JSON (el texto ya va escapado, es seguro usar innerHTML)
function highlight(obj) {
  const json = escapeHtml(JSON.stringify(obj, null, 2));
  return json.replace(/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+\.?\d*)/g, (m, str, colon, bool, num) => {
    if (str) return colon ? `<span class="j-key">${str}</span>${colon}` : `<span class="j-str">${str}</span>`;
    if (bool) return `<span class="j-bool">${bool}</span>`;
    if (num) return `<span class="j-num">${num}</span>`;
    return m;
  });
}

export default function ApiDemo() {
  const [selected, setSelected] = useState(ENDPOINTS[0]);
  const [body, setBody] = useState(ENDPOINTS[2].body);
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function pick(ep) {
    clearTimeout(timer.current);
    setLoading(false);
    setSelected(ep);
    setRes(null);
  }

  function send() {
    setLoading(true);
    setRes(null);
    const ms = 90 + Math.floor(Math.random() * 260);
    timer.current = setTimeout(() => {
      setRes({ ...selected.handler(body), ms });
      setLoading(false);
    }, ms + 250);
  }

  const ok = res && res.status < 300;

  return (
    <div className="demo demo--api">
      <div className="endpoints">
        {ENDPOINTS.map((ep) => (
          <button key={ep.id} className={selected.id === ep.id ? 'is-on' : ''} onClick={() => pick(ep)}>
            <b className={`m m--${ep.method}`}>{ep.method}</b>
            <code>{ep.path}</code>
          </button>
        ))}
      </div>

      {selected.method === 'POST' && (
        <label className="api__body">
          <span className="demo__label">Cuerpo (JSON editable — prueba a romperlo)</span>
          <textarea rows={5} spellCheck={false} value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
      )}

      <div className="demo__row demo__row--between">
        <code className="api__url">
          {selected.method} {selected.path}
        </code>
        <button className="btn btn--primary btn--small" onClick={send} disabled={loading}>
          {loading ? 'Enviando…' : 'Enviar ▶'}
        </button>
      </div>

      <div className="api__out">
        {!res && !loading && <p className="demo__hint">Pulsa «Enviar» para ver la respuesta del servidor</p>}
        {loading && <p className="demo__hint">Esperando respuesta…</p>}
        {res && (
          <>
            <div className="api__meta">
              <span className={ok ? 'st st--ok' : 'st st--err'}>{res.status}</span>
              <span>{res.ms} ms</span>
              <span>application/json</span>
            </div>
            <pre dangerouslySetInnerHTML={{ __html: highlight(res.data) }} />
          </>
        )}
      </div>
    </div>
  );
}
