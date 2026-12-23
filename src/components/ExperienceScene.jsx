import { useEffect, useRef } from 'react';
import { ExperienceController } from '../three/ExperienceController.js';
import { useExperience } from '../context/ExperienceContext.jsx';

// Monta la escena 3D. Toda la lógica vive en ExperienceController (JS puro);
// este componente solo lo crea, lo conecta al contexto y lo destruye al salir.
export default function ExperienceScene() {
  const mountRef = useRef(null);
  const exp = useExperience();

  // El controlador se crea una sola vez: usamos una ref para que sus callbacks
  // siempre llamen a la versión más reciente de las acciones del contexto.
  const expRef = useRef(exp);
  expRef.current = exp;

  useEffect(() => {
    const controller = new ExperienceController(mountRef.current, {
      onArrive: () => expRef.current.handleArrive(),
      onSelect: (id) => expRef.current.selectService(id),
      onHover: (id) => expRef.current.setHoverId(id),
      onGait: (g) => expRef.current.setGait(g),
      onStreetProgress: (p) => expRef.current.setStreetProgress(p),
    });
    expRef.current.controllerRef.current = controller;

    controller
      .init((p, label) => expRef.current.setLoad(p, label))
      .then(() => expRef.current.markReady())
      .catch((err) => {
        if (err?.message === 'disposed') return;
        console.error('[REISLANDWEB] Error iniciando la escena 3D', err);
        expRef.current.setError('No se pudo iniciar el 3D. Comprueba que tu navegador soporta WebGL2.');
      });

    return () => {
      controller.dispose();
      expRef.current.controllerRef.current = null;
    };
  }, []);

  return <div ref={mountRef} className="scene" aria-hidden="true" />;
}
