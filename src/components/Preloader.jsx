import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useExperience } from '../context/ExperienceContext.jsx';

// Pantalla de precarga REAL: la barra refleja el progreso que informa
// ExperienceController.init() (motor, modelos .glb, texturas, ciudad, shaders…).
// Solo cuando termina todo aparece el botón ENTRAR.
export default function Preloader() {
  const { phase, progress, loadLabel, error, start } = useExperience();
  const rootRef = useRef(null);
  const barRef = useRef(null);
  const numRef = useRef(null);
  const btnRef = useRef(null);
  const shown = useRef({ v: 0 });
  const [gone, setGone] = useState(false);

  // Suaviza la barra y el contador con GSAP (sin transiciones CSS)
  useEffect(() => {
    const tween = gsap.to(shown.current, {
      v: progress,
      duration: 0.45,
      ease: 'power1.out',
      overwrite: true,
      onUpdate: () => {
        if (barRef.current) barRef.current.style.width = `${shown.current.v}%`;
        if (numRef.current) numRef.current.textContent = String(Math.round(shown.current.v)).padStart(3, '0');
      },
    });
    return () => tween.kill();
  }, [progress]);

  // Entrada del botón cuando todo está listo
  useEffect(() => {
    if (phase === 'ready' && btnRef.current) {
      gsap.fromTo(btnRef.current, { autoAlpha: 0, y: 16, scale: 0.95 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, ease: 'back.out(1.6)' });
    }
  }, [phase]);

  function enter() {
    start();
    gsap.to(rootRef.current, { autoAlpha: 0, duration: 0.9, ease: 'power2.inOut', onComplete: () => setGone(true) });
  }

  if (gone) return null;

  return (
    <div ref={rootRef} className="preloader" role="status" aria-live="polite">
      <div className="preloader__inner">
        <div className="preloader__logo">
          <span className="preloader__diamond" />
          <h1>
            REISLAND<span>WEB</span>
          </h1>
          <p>DIGITAL SOLUTIONS</p>
        </div>

        {error ? (
          <p className="preloader__error">{error}</p>
        ) : (
          <>
            <div className="preloader__bar" aria-hidden="true">
              <div ref={barRef} className="preloader__fill" />
            </div>
            <div className="preloader__meta">
              <span>{phase === 'ready' ? 'Sistema listo' : loadLabel}…</span>
              <span>
                <b ref={numRef}>000</b>%
              </span>
            </div>
          </>
        )}

        <button
          ref={btnRef}
          className="btn btn--primary preloader__btn"
          onClick={enter}
          disabled={phase !== 'ready'}
          style={{ visibility: phase === 'ready' ? 'visible' : 'hidden' }}
        >
          ENTRAR A LA EXPERIENCIA
        </button>
        <p className="preloader__hint">Usa la rueda del ratón, el dedo o las flechas para avanzar</p>
      </div>
    </div>
  );
}
