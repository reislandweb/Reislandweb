import { createContext, useContext, useRef, useState } from 'react';
import { getService } from '../data/services.js';

// ─────────────────────────────────────────────────────────────
// CONTEXTO GLOBAL DE LA EXPERIENCIA
//
// phase (fase actual):
//   loading   → precarga real de recursos
//   ready     → todo cargado, esperando el botón "ENTRAR"
//   street    → calle con scroll (camina / corre)
//   hub       → núcleo central: elegir servicio
//   running   → el personaje corre hacia una isla
//   section   → en la isla: descripción + demo + botón "Salir"
//   returning → el personaje vuelve corriendo al núcleo
// ─────────────────────────────────────────────────────────────

const ExperienceContext = createContext(null);

export function ExperienceProvider({ children }) {
  const controllerRef = useRef(null); // instancia de ExperienceController
  const phaseRef = useRef('loading'); // copia síncrona para evitar valores "viejos" en callbacks

  const [phase, setPhaseState] = useState('loading');
  const [progress, setProgress] = useState(0);
  const [loadLabel, setLoadLabel] = useState('Iniciando');
  const [error, setError] = useState(null);
  const [streetProgress, setStreetProgress] = useState(0); // 0-100
  const [gait, setGait] = useState('idle'); // idle | walk | run
  const [hoverId, setHoverId] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactService, setContactService] = useState('');

  const setPhase = (p) => {
    phaseRef.current = p;
    setPhaseState(p);
  };

  const ctrl = () => controllerRef.current;

  const value = {
    // estado
    phase,
    progress,
    loadLabel,
    error,
    streetProgress,
    gait,
    hoverId,
    activeId,
    activeService: getService(activeId),
    contactOpen,
    contactService,
    controllerRef,

    // ── llamadas desde la escena 3D ──
    setLoad(p, label) {
      setProgress(Math.round(p));
      if (label) setLoadLabel(label);
    },
    markReady() {
      setProgress(100);
      setPhase('ready');
    },
    setError,
    setStreetProgress: (p) => setStreetProgress(Math.round(p * 100)), // mismo valor → React no re-renderiza
    setGait,
    setHoverId,
    handleArrive() {
      if (phaseRef.current !== 'street') return;
      setPhase('hub');
      ctrl()?.enterHub();
    },

    // ── acciones del usuario ──
    start() {
      if (phaseRef.current !== 'ready') return;
      ctrl()?.beginStreet();
      setPhase('street');
    },
    skipIntro() {
      ctrl()?.skipIntro();
    },
    async selectService(id) {
      if (phaseRef.current !== 'hub') return;
      setActiveId(id);
      setPhase('running');
      await ctrl()?.goToService(id);
      setPhase('section');
    },
    async exitService() {
      if (phaseRef.current !== 'section') return;
      setPhase('returning');
      await ctrl()?.returnToCore();
      setActiveId(null);
      setPhase('hub');
      ctrl()?.enterHub();
    },
    openContact(serviceId = '') {
      setContactService(serviceId);
      setContactOpen(true);
      ctrl()?.setInputBlocked(true);
    },
    closeContact() {
      setContactOpen(false);
      ctrl()?.setInputBlocked(false);
    },
  };

  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}

export function useExperience() {
  const ctx = useContext(ExperienceContext);
  if (!ctx) throw new Error('useExperience debe usarse dentro de <ExperienceProvider>');
  return ctx;
}
