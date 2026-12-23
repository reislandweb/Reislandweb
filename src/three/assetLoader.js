import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ─────────────────────────────────────────────────────────────
// Carga de modelos .glb CON FALLBACK.
// Si el archivo no existe devuelve `null` y la escena usa su
// geometría procedural. Así nunca se rompe la carga.
// ─────────────────────────────────────────────────────────────

/** LoadingManager compartido: úsalo también para texturas/HDRIs que añadas. */
export function createLoadManager() {
  return new THREE.LoadingManager();
}

/**
 * Comprueba si el archivo existe de verdad.
 * (Vite devuelve index.html con 200 para rutas inexistentes, por eso miramos el content-type.)
 */
async function modelExists(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const type = res.headers.get('content-type') || '';
    return !type.includes('text/html');
  } catch {
    return false;
  }
}

/** Devuelve el glTF cargado o `null` si no existe / falla. */
export async function loadGLB(url, manager) {
  if (!(await modelExists(url))) return null;
  try {
    return await new GLTFLoader(manager).loadAsync(url);
  } catch (err) {
    console.warn(`[REISLANDWEB] No se pudo leer ${url}, uso la versión procedural.`, err);
    return null;
  }
}
