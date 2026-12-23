import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ─────────────────────────────────────────────────────────────
// Pipeline: RenderPass → UnrealBloomPass → OutputPass
// El OutputPass aplica el tone mapping (ACES) y la conversión a sRGB,
// así el bloom trabaja en HDR y no "quema" la imagen.
// ─────────────────────────────────────────────────────────────
export function createPipeline(renderer, scene, camera, width, height, pixelRatio) {
  // Render target HDR con MSAA para que las líneas LED finas no se vean dentadas.
  const target = new THREE.WebGLRenderTarget(width * pixelRatio, height * pixelRatio, {
    type: THREE.HalfFloatType,
    samples: 4,
  });

  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(width, height);

  composer.addPass(new RenderPass(scene, camera));

  // strength, radius, threshold → threshold alto: solo brillan LEDs y emisivos (valores HDR > 1)
  // Si ves la imagen "quemada", baja `strength`; si quieres más resplandor, súbelo (0.3 – 0.8).
  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.32, 0.35, 1.05);
  composer.addPass(bloom);

  composer.addPass(new OutputPass());

  return {
    composer,
    bloom,
    setSize(w, h, pr) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
    },
    render: () => composer.render(),
    dispose() {
      composer.dispose();
      target.dispose();
    },
  };
}
