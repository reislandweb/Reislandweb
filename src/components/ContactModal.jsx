import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { SERVICES } from '../data/services.js';
import { CONTACT_EMAIL } from '../data/contact.js';
import { useExperience } from '../context/ExperienceContext.jsx';

// Modal de contacto. Sin backend: abre el correo del usuario con el mensaje preparado.
export default function ContactModal() {
  const { contactOpen, contactService, closeContact } = useExperience();
  const backdropRef = useRef(null);
  const cardRef = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', service: '', message: '' });
  const [sent, setSent] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Abrir / cerrar con GSAP
  useEffect(() => {
    if (contactOpen) {
      setMounted(true);
      setSent(false);
      setForm((f) => ({ ...f, service: contactService || f.service }));
    } else if (mounted) {
      const tl = gsap.timeline({ onComplete: () => setMounted(false) });
      tl.to(cardRef.current, { autoAlpha: 0, y: 30, scale: 0.97, duration: 0.3, ease: 'power2.in' }, 0);
      tl.to(backdropRef.current, { autoAlpha: 0, duration: 0.3 }, 0);
    }
  }, [contactOpen]);

  useEffect(() => {
    if (!contactOpen || !mounted) return;
    gsap.fromTo(backdropRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 });
    gsap.fromTo(cardRef.current, { autoAlpha: 0, y: 40, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: 'power3.out' });
  }, [contactOpen, mounted]);

  // Cerrar con ESC
  useEffect(() => {
    if (!contactOpen) return;
    const onKey = (e) => e.key === 'Escape' && closeContact();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [contactOpen]);

  if (!mounted) return null;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    const service = SERVICES.find((s) => s.id === form.service)?.name || 'Consulta general';
    const subject = encodeURIComponent(`[REISLANDWEB] ${service} — ${form.name}`);
    const body = encodeURIComponent(`Nombre: ${form.name}\nEmail: ${form.email}\nServicio: ${service}\n\n${form.message}`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    setSent(true);
    gsap.fromTo('.contact__ok', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5 });
  }

  return (
    <div ref={backdropRef} className="contact" onMouseDown={(e) => e.target === e.currentTarget && closeContact()}>
      <div ref={cardRef} className="contact__card" role="dialog" aria-modal="true" aria-label="Contacto">
        <button className="contact__close" onClick={closeContact} aria-label="Cerrar">
          ×
        </button>
        <h2>Hablemos de tu proyecto</h2>
        <p>Cuéntame qué necesitas y te respondo lo antes posible.</p>

        <form onSubmit={submit}>
          <label>
            Nombre
            <input required type="text" value={form.name} onChange={set('name')} placeholder="Tu nombre" />
          </label>
          <label>
            Email
            <input required type="email" value={form.email} onChange={set('email')} placeholder="tu@email.com" />
          </label>
          <label>
            Servicio
            <select value={form.service} onChange={set('service')}>
              <option value="">Consulta general</option>
              {SERVICES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Mensaje
            <textarea required rows={4} value={form.message} onChange={set('message')} placeholder="Describe brevemente tu idea…" />
          </label>
          <button className="btn btn--primary" type="submit">
            Enviar mensaje
          </button>
          {sent && <p className="contact__ok">Se abrirá tu cliente de correo con el mensaje listo para enviar. ¡Gracias!</p>}
        </form>
      </div>
    </div>
  );
}
