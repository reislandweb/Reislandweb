import { useEffect, useRef, useState } from 'react';
import { useExperience } from '../context/ExperienceContext.jsx';
import { slideIn, slideOut, isDesktop, enterStagger } from '../animations.js';
import FrontendDemo from '../demos/FrontendDemo.jsx';
import SaasDemo from '../demos/SaasDemo.jsx';
import ApiDemo from '../demos/ApiDemo.jsx';
import CloudDemo from '../demos/CloudDemo.jsx';
import EcommerceDemo from '../demos/EcommerceDemo.jsx';
import AiDemo from '../demos/AiDemo.jsx';

// Registro de demos: id del servicio → componente. Para un servicio nuevo, añade aquí su demo.
const DEMOS = {
  frontend: FrontendDemo,
  saas: SaasDemo,
  api: ApiDemo,
  cloud: CloudDemo,
  ecommerce: EcommerceDemo,
  ai: AiDemo,
};

// Panel de la sección: descripción + demo interactiva + botón "Salir".
export default function ServiceDemo() {
  const { phase, activeService: service, exitService, openContact } = useExperience();
  const panelRef = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const open = phase === 'section' && service;

  useEffect(() => {
    if (!open) return;
    setLeaving(false);
    const desktop = isDesktop();
    slideIn(panelRef.current, desktop ? { x: 90 } : { y: 90 });
    enterStagger(panelRef.current, { delay: 0.35, y: 14, stagger: 0.07 });
  }, [open, service?.id]);

  if (!open) return null;
  const Demo = DEMOS[service.id];

  // "Salir": el panel se retira con GSAP y después el personaje vuelve corriendo al núcleo.
  function handleExit() {
    if (leaving) return;
    setLeaving(true);
    const desktop = isDesktop();
    slideOut(panelRef.current, { ...(desktop ? { x: 90 } : { y: 90 }), onComplete: exitService });
  }

  return (
    <aside ref={panelRef} className="panel" style={{ '--c': service.color, visibility: 'hidden' }} aria-label={service.name}>
      <header className="panel__head">
        <div>
          <span className="panel__num">{String(service.index).padStart(2, '0')} / 06</span>
          <h2>{service.name}</h2>
        </div>
        <button className="btn btn--exit" onClick={handleExit} disabled={leaving}>
          ← Salir
        </button>
      </header>

      <div className="panel__body">
        <p className="panel__tagline" data-anim>
          {service.tagline}
        </p>
        <p className="panel__text" data-anim>
          {service.description}
        </p>

        <div className="panel__cols" data-anim>
          <section>
            <h3>Qué ofrece REISLANDWEB</h3>
            <ul>
              {service.offers.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </section>
          <section>
            <h3>Qué aporta a tu negocio</h3>
            <ul>
              {service.benefits.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </section>
        </div>

        {service.note && (
          <p className="panel__note" data-anim>
            {service.note}
          </p>
        )}

        <div className="panel__chips" data-anim>
          {service.tech.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>

        <h3 className="panel__demoTitle" data-anim>
          Demo interactiva
        </h3>
        <div className="panel__demo" data-anim>
          <Demo service={service} />
        </div>

        <div className="panel__cta" data-anim>
          <button className="btn btn--primary" onClick={() => openContact(service.id)}>
            Quiero este servicio
          </button>
          <button className="btn btn--ghost" onClick={handleExit} disabled={leaving}>
            ← Salir y elegir otro
          </button>
        </div>
      </div>
    </aside>
  );
}
