import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

// DEMO 6 · INTELIGENCIA ARTIFICIAL: chat/asistente web SIMULADO.
// No usa ninguna IA real: respuestas predefinidas por palabras clave, para enseñar la experiencia.
// En un proyecto real, `answer()` se sustituye por una llamada a tu API que conecta con un modelo de IA.

const KNOWLEDGE = [
  { keys: ['hora', 'abierto', 'abren', 'cierran'], text: 'Atendemos de lunes a viernes de 9:00 a 19:00. Fuera de ese horario puedo tomarte los datos y un compañero te contacta mañana a primera hora.' },
  { keys: ['precio', 'cuesta', 'tarifa', 'presupuesto', 'coste'], text: 'Cada proyecto es a medida. Si me dices qué necesitas (web, tienda, panel…), preparo una estimación inicial y la enviamos a tu correo.' },
  { keys: ['cita', 'reserv', 'reunión', 'reunion', 'llamada'], text: '¡Claro! Tengo huecos mañana a las 10:30 y a las 16:00. ¿Cuál prefieres? Te lo confirmo por email y lo añado al calendario.' },
  { keys: ['devol', 'cambio', 'reembolso'], text: 'Puedes devolver cualquier producto en 30 días. Genero la etiqueta de envío al momento y el reembolso llega en 3–5 días laborables.' },
  { keys: ['pedido', 'envío', 'envio', 'seguimiento'], text: 'Tu pedido PED-4821 salió ayer y llegará mañana antes de las 14:00. Puedes seguirlo con este enlace de seguimiento.' },
  { keys: ['hola', 'buenas', 'hey'], text: '¡Hola! Soy el asistente de la web. Puedo resolver dudas, reservar citas y gestionar pedidos. ¿En qué te ayudo?' },
];
const FALLBACK = 'En esta demo solo respondo a unas preguntas de ejemplo. Prueba con los botones de abajo. En tu web, el asistente se conecta a tus datos reales.';
const QUICK = ['¿Cuál es el horario?', 'Quiero reservar una cita', '¿Dónde está mi pedido?', '¿Cómo hago una devolución?'];

const answer = (q) => {
  const l = q.toLowerCase();
  return (KNOWLEDGE.find((k) => k.keys.some((w) => l.includes(w))) || { text: FALLBACK }).text;
};

function Dots() {
  const ref = useRef(null);
  useEffect(() => {
    const tween = gsap.to(ref.current.children, { y: -4, opacity: 1, duration: 0.35, yoyo: true, repeat: -1, stagger: 0.15, ease: 'sine.inOut' });
    return () => tween.kill();
  }, []);
  return (
    <span ref={ref} className="dots">
      <i />
      <i />
      <i />
    </span>
  );
}

export default function AiDemo() {
  const [messages, setMessages] = useState([{ id: 0, role: 'bot', text: '¡Hola! Soy el asistente de REISLANDWEB (demo simulada). Pregúntame algo 👇' }]);
  const [thinking, setThinking] = useState(false);
  const [input, setInput] = useState('');
  const logRef = useRef(null);
  const nextId = useRef(1);
  const timers = useRef([]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, thinking]);
  useEffect(() => () => timers.current.forEach((t) => (clearTimeout(t), clearInterval(t))), []);

  function send(text) {
    const q = text.trim();
    if (!q || thinking) return;
    setInput('');
    setMessages((m) => [...m, { id: nextId.current++, role: 'user', text: q }]);
    setThinking(true);

    const full = answer(q);
    const id = nextId.current++;
    const t1 = setTimeout(() => {
      setThinking(false);
      setMessages((m) => [...m, { id, role: 'bot', text: '' }]);
      let i = 0;
      const t2 = setInterval(() => {
        i += 2;
        setMessages((m) => m.map((x) => (x.id === id ? { ...x, text: full.slice(0, i) } : x)));
        if (i >= full.length) clearInterval(t2);
      }, 18);
      timers.current.push(t2);
    }, 900);
    timers.current.push(t1);
  }

  return (
    <div className="demo demo--ai">
      <div className="chat">
        <div className="chat__head">
          <span className="chat__avatar">🤖</span>
          <div>
            <b>Asistente web</b>
            <small>● en línea · demo simulada</small>
          </div>
        </div>
        <div className="chat__log" ref={logRef}>
          {messages.map((m) => (
            <p key={m.id} className={`msg msg--${m.role}`}>
              {m.text}
            </p>
          ))}
          {thinking && (
            <p className="msg msg--bot">
              <Dots />
            </p>
          )}
        </div>
        <div className="chat__quick">
          {QUICK.map((q) => (
            <button key={q} onClick={() => send(q)} disabled={thinking}>
              {q}
            </button>
          ))}
        </div>
        <form
          className="chat__form"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escribe un mensaje…" aria-label="Mensaje" />
          <button className="btn btn--primary btn--small" type="submit" disabled={thinking || !input.trim()}>
            Enviar
          </button>
        </form>
      </div>
      <p className="demo__hint">Simulación local sin IA real. En tu proyecto se conecta a un modelo de IA mediante API.</p>
    </div>
  );
}
