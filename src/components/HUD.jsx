import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SERVICES } from '../data/services.js';
import { useExperience } from '../context/ExperienceContext.jsx';
import { enterStagger } from '../animations.js';

const GAIT_LABEL = { idle: 'EN PAUSA', walk: 'CAMINANDO', run: 'CORRIENDO' };

// HUD: marca, contacto, indicadores de la calle y menú de los 6 servicios.
export default function HUD() {
  const { phase, streetProgress, gait, hoverId, activeService, controllerRef, selectService, skipIntro, openContact } = useExperience();
  const rootRef = useRef(null);
  const hintRef = useRef(null);
  const fillRef = useRef(null);

  // Entrada escalonada cada vez que cambia la fase
  useEffect(() => {
    enterStagger(rootRef.current, { delay: phase === 'hub' ? 1.2 : 0.1 });
  }, [phase]);

  // Flecha del hint de scroll rebotando (GSAP, sin CSS)
  useEffect(() => {
    if (phase !== 'street' || !hintRef.current) return;
    const tween = gsap.to(hintRef.current, { y: 7, duration: 0.7, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    return () => tween.kill();
  }, [phase]);

  useEffect(() => {
    if (fillRef.current) gsap.to(fillRef.current, { width: `${streetProgress}%`, duration: 0.3, overwrite: true });
  }, [streetProgress]);

  if (phase === 'loading' || phase === 'ready') return null;

  const hover = (id) => controllerRef.current?.setHover(id);

  return (
    <div ref={rootRef} className="hud">
      <header className="hud__top">
        <div className="hud__brand">
          <span className="hud__diamond" />
          <strong>
            REISLAND<span>WEB</span>
          </strong>
        </div>
        <button className="btn btn--ghost" onClick={() => openContact()}>
          Contacto
        </button>
      </header>

      {phase === 'street' && (
        <div className="hud__street">
          {streetProgress < 4 && (
            <div className="hud__scrollhint" data-anim>
              <div ref={hintRef} className="hud__mouse" aria-hidden="true">
                <i />
              </div>
              <span>Haz scroll para avanzar</span>
              <small>Despacio caminas · rápido corres</small>
            </div>
          )}
          <div className="hud__gauge" data-anim>
            <div className="hud__gaugeHead">
              <span className={`hud__gait hud__gait--${gait}`}>{GAIT_LABEL[gait]}</span>
              <span>{streetProgress}%</span>
            </div>
            <div className="hud__track">
              <div ref={fillRef} className="hud__fill" />
            </div>
          </div>
          <button className="btn btn--ghost btn--small" data-anim onClick={skipIntro}>
            Saltar al núcleo ›
          </button>
        </div>
      )}

      {phase === 'hub' && (
        <nav className="hud__menu" aria-label="Servicios de REISLANDWEB">
          <h2 data-anim>Elige un servicio</h2>
          <p data-anim>Haz clic en una isla o en la lista</p>
          <ul>
            {SERVICES.map((s) => (
              <li key={s.id} data-anim>
                <button
                  className={`hud__item${hoverId === s.id ? ' is-hover' : ''}`}
                  style={{ '--c': s.color }}
                  onClick={() => selectService(s.id)}
                  onMouseEnter={() => hover(s.id)}
                  onMouseLeave={() => hover(null)}
                  onFocus={() => hover(s.id)}
                  onBlur={() => hover(null)}
                >
                  <b>{String(s.index).padStart(2, '0')}</b>
                  <span>
                    {s.name}
                    <small>{s.short}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {(phase === 'running' || phase === 'returning') && (
        <div className="hud__status" data-anim>
          <span className="hud__dot" />
          {phase === 'running' && activeService ? `Corriendo hacia ${activeService.name}…` : 'Volviendo al núcleo central…'}
        </div>
      )}
    </div>
  );
}
