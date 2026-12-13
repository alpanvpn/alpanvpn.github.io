import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { ALPAN_CONFIG } from '../data/alpanData';

export interface Preloaded3DAssets {
  gltf: GLTF | null;
  botTexture: THREE.Texture | null;
  serversTexture: THREE.Texture | null;
  usedFallbackModel: boolean;
}

let cachedAssets: Preloaded3DAssets | null = null;
let preloadPromise: Promise<Preloaded3DAssets> | null = null;

function loadTextureHighQuality(url: string): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      () => resolve(null)
    );
  });
}

function loadGlbWithTimeout(url: string, timeoutMs = 4500): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.setCrossOrigin('anonymous');

    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    loader.setDRACOLoader(draco);

    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        draco.dispose();
        reject(new Error(`GLB load timeout: ${url}`));
      }
    }, timeoutMs);

    loader.load(
      url,
      (gltf) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          draco.dispose();
          resolve(gltf);
        }
      },
      undefined,
      (err) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          draco.dispose();
          reject(err);
        }
      }
    );
  });
}

async function loadIphoneModel(): Promise<GLTF | null> {
  try {
    return await loadGlbWithTimeout(ALPAN_CONFIG.glbPrimaryUrl, 4500);
  } catch {
    try {
      return await loadGlbWithTimeout(ALPAN_CONFIG.glbFallbackUrl, 4500);
    } catch {
      return null;
    }
  }
}

export function getCached3DAssets(): Preloaded3DAssets | null {
  return cachedAssets;
}

export function preloadAlpanAssets(): Promise<Preloaded3DAssets> {
  if (cachedAssets) return Promise.resolve(cachedAssets);
  if (preloadPromise) return preloadPromise;

  THREE.Cache.enabled = true;

  preloadPromise = Promise.all([
    loadIphoneModel(),
    loadTextureHighQuality(ALPAN_CONFIG.botScreenshotPath),
    loadTextureHighQuality(ALPAN_CONFIG.serversScreenshotPath),
  ]).then(([gltf, botTexture, serversTexture]) => {
    cachedAssets = {
      gltf,
      botTexture,
      serversTexture,
      usedFallbackModel: !gltf,
    };
    return cachedAssets;
  });

  return preloadPromise;
}
