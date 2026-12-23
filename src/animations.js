import gsap from 'gsap';

// Pequeños ayudantes GSAP compartidos por los componentes React.
// Regla del proyecto: NINGUNA animación en CSS, todo pasa por aquí o por Three.js.

/** Entrada escalonada de todos los elementos [data-anim] dentro de `root`. */
export function enterStagger(root, { y = 18, stagger = 0.06, duration = 0.6, delay = 0 } = {}) {
  if (!root) return null;
  const items = root.querySelectorAll('[data-anim]');
  if (!items.length) return null;
  return gsap.fromTo(items, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, stagger, duration, delay, ease: 'power3.out', overwrite: 'auto' });
}

/** Aparece desde un lado (panel de servicio, modal…). */
export function slideIn(el, { x = 0, y = 0, duration = 0.7, delay = 0 } = {}) {
  return gsap.fromTo(el, { autoAlpha: 0, x, y }, { autoAlpha: 1, x: 0, y: 0, duration, delay, ease: 'power3.out' });
}

/** Sale hacia un lado. Devuelve el tween (acepta onComplete). */
export function slideOut(el, { x = 0, y = 0, duration = 0.45, onComplete } = {}) {
  return gsap.to(el, { autoAlpha: 0, x, y, duration, ease: 'power2.in', onComplete });
}

/** Pequeño "pop" para llamar la atención (contadores, badges). */
export function bump(el) {
  if (!el) return;
  gsap.fromTo(el, { scale: 1 }, { scale: 1.3, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' });
}

export const isDesktop = () => window.innerWidth > 900;
