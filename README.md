# REISLANDWEB · Digital Solutions

Web 3D tipo videojuego: calle futurista → núcleo (cerebro + pirámide) → 6 islas de servicios con demo interactiva.
Stack: **React + Vite (JavaScript)** · **Three.js** (+ EffectComposer / UnrealBloomPass / OutputPass) · **GSAP** · CSS propio.

## Arrancar

```bash
npm install
npm run dev        # desarrollo  → http://localhost:5173
npm run build      # producción  → carpeta dist/
npm run preview    # probar el build
```

## Estructura

```
public/models/          ← aquí van tus .glb (ver LEEME.txt)
src/
  main.jsx · App.jsx
  animations.js         ← ayudantes GSAP (entradas, salidas, bump)
  context/ExperienceContext.jsx   ← estado global (fase, progreso, servicio activo) con useContext
  components/
    Preloader.jsx       ← precarga REAL (progreso de ExperienceController.init)
    ExperienceScene.jsx ← monta el canvas 3D
    HUD.jsx             ← marca, indicadores de la calle, menú de los 6 servicios
    ServiceDemo.jsx     ← panel de sección + demo + botón "Salir"
    ContactModal.jsx    ← formulario de contacto (mailto:)
  demos/                ← las 6 mini-demos (Frontend, SaaS, API, Nube, E-commerce, IA)
  data/services.js      ← textos y datos de los 6 servicios (edita aquí)
  data/contact.js       ← CAMBIA el email de contacto
  three/
    ExperienceController.js ← el "director": renderer, bucle, cámara con GSAP, scroll, clics
    config.js           ← rutas .glb, medidas, velocidades caminar/correr
    assetLoader.js      ← carga .glb con fallback + LoadingManager
    postprocessing.js   ← Bloom + OutputPass (ajusta `strength` si quieres más/menos brillo)
    character.js        ← personaje procedural / .glb con AnimationMixer
    world.js · core.js · islands.js · utils.js
  styles/               ← CSS con variables :root. SIN transition ni @keyframes
```

## Flujo (fases)

`loading → ready → street → hub → running → section → returning → hub …`

- **Scroll / dedo / flechas** avanzan al personaje. Lento = camina, rápido = corre. La cámara pasa de 3ª a 1ª persona.
- En el núcleo aparecen las 6 islas (clic en la escena o en el menú).
- El personaje **corre** a la isla; se abre el panel con descripción + demo.
- **Salir** → el panel se retira y el personaje vuelve corriendo al núcleo.

## Añadir tus modelos .glb

Lee `public/models/LEEME.txt`. Nombres: `personaje.glb`, `nucleo.glb`, `islas.glb`.
Si no existen, se usa la geometría procedural automáticamente.
Puntos exactos a tocar: `src/three/character.js` (cabecera), `src/three/core.js` (`GLB_SCALE`/`GLB_POSITION`) y `src/three/islands.js` (nodos `isla_*`).

## Añadir un servicio nuevo

1. Añádelo en `src/data/services.js`.
2. Crea su demo en `src/demos/` y regístrala en `src/components/ServiceDemo.jsx` (objeto `DEMOS`).
3. Añade sus "props" 3D en `PROPS` de `src/three/islands.js`.

## Notas

- Sin `<StrictMode>` a propósito (montaría la escena 3D dos veces en desarrollo).
- Las demos de API e IA son **simulaciones locales** (no hay backend ni IA real).
- El formulario de contacto abre el correo del usuario (`mailto:`). Sustitúyelo por tu API cuando tengas backend.
- La app de IA deja claro que no se entrena IA desde cero. No hay "App Móvil".
