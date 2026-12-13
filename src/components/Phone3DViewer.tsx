import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
import { getCached3DAssets, preloadAlpanAssets } from '../three/assetPreloader';

interface Phone3DViewerProps {
  variant: 'bot' | 'servers';
  entranceFrom: 'right' | 'left';
  revealActive?: boolean;
  fallbackImage: string;
  caption: string;
  className?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function createScreenPlaneGeometry(
  width: number,
  height: number,
  radius: number,
  imageAspect = 1177 / 2560
): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(width, height, radius);
  const geom = new THREE.ShapeGeometry(shape, 24);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);

  // Aspect-correct cover mapping so 1177x2560 UI screenshot is never stretched
  const planeAspect = width / height;
  let uScale = 1;
  let vScale = 1;
  if (planeAspect > imageAspect) {
    vScale = imageAspect / planeAspect;
  } else {
    uScale = planeAspect / imageAspect;
  }
  const uOffset = (1 - uScale) * 0.5;
  const vOffset = (1 - vScale) * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const uNorm = (px + width / 2) / width;
    const vNorm = (py + height / 2) / height;
    uvs[i * 2] = uOffset + uNorm * uScale;
    uvs[i * 2 + 1] = vOffset + vNorm * vScale;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geom;
}

function buildProceduralIphone17Pro(screenTexture: THREE.Texture | null): THREE.Group {
  const group = new THREE.Group();
  const phoneW = 1.48;
  const phoneH = 3.06;
  const phoneD = 0.16;

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0x26262c,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.35,
  });
  const bodyShape = createRoundedRectShape(phoneW, phoneH, 0.23);
  const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
    depth: phoneD,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 4,
  });
  bodyGeom.center();
  group.add(new THREE.Mesh(bodyGeom, titaniumMat));

  const backMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d0d11,
    metalness: 0.2,
    roughness: 0.32,
    clearcoat: 0.85,
  });
  const backPlane = new THREE.Mesh(
    createScreenPlaneGeometry(phoneW * 0.96, phoneH * 0.96, 0.21),
    backMat
  );
  backPlane.rotation.y = Math.PI;
  backPlane.position.z = -phoneD / 2 - 0.026;
  group.add(backPlane);

  const bumpShape = createRoundedRectShape(0.68, 0.68, 0.16);
  const bumpGeom = new THREE.ExtrudeGeometry(bumpShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3,
  });
  bumpGeom.center();
  const bumpMesh = new THREE.Mesh(bumpGeom, titaniumMat);
  bumpMesh.position.set(phoneW * 0.2, phoneH * 0.32, -phoneD / 2 - 0.045);
  group.add(bumpMesh);

  const lensRingMat = new THREE.MeshStandardMaterial({
    color: 0x3b3b44,
    metalness: 0.9,
    roughness: 0.18,
  });
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x060914,
    metalness: 0.4,
    roughness: 0.05,
    clearcoat: 1,
  });
  [
    [phoneW * 0.31, phoneH * 0.38],
    [phoneW * 0.31, phoneH * 0.26],
    [phoneW * 0.11, phoneH * 0.32],
  ].forEach(([lx, ly]) => {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.04, 24),
      lensRingMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(lx, ly, -phoneD / 2 - 0.07);
    group.add(ring);

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.045, 24),
      lensGlassMat
    );
    glass.rotation.x = Math.PI / 2;
    glass.position.set(lx, ly, -phoneD / 2 - 0.072);
    group.add(glass);
  });

  const bezelMesh = new THREE.Mesh(
    createScreenPlaneGeometry(phoneW * 0.965, phoneH * 0.975, 0.21),
    new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.15, metalness: 0.1 })
  );
  bezelMesh.position.z = phoneD / 2 + 0.026;
  group.add(bezelMesh);

  const img = screenTexture?.image as { width?: number; height?: number } | undefined;
  const imgAspect = img?.width && img?.height ? img.width / img.height : 1177 / 2560;

  // toneMapped: false preserves crisp native screenshot colors without ACESFilmic washout
  const displayMat = new THREE.MeshBasicMaterial({
    map: screenTexture || null,
    color: screenTexture ? 0xffffff : 0x16090e,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const displayMesh = new THREE.Mesh(
    createScreenPlaneGeometry(phoneW * 0.905, phoneH * 0.946, 0.175, imgAspect),
    displayMat
  );
  displayMesh.position.z = phoneD / 2 + 0.029;
  group.add(displayMesh);

  const islandRim = new THREE.Mesh(
    createScreenPlaneGeometry(0.415, 0.118, 0.059),
    new THREE.MeshBasicMaterial({
      color: 0x1a1a20,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    })
  );
  islandRim.position.set(0, phoneH * 0.438, phoneD / 2 + 0.038);
  islandRim.renderOrder = 4;
  group.add(islandRim);

  const islandMesh = new THREE.Mesh(
    createScreenPlaneGeometry(0.402, 0.108, 0.054),
    new THREE.MeshBasicMaterial({
      color: 0x050507,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    })
  );
  islandMesh.position.set(0, phoneH * 0.438, phoneD / 2 + 0.04);
  islandMesh.renderOrder = 5;
  group.add(islandMesh);

  const lensDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.025, 20),
    new THREE.MeshBasicMaterial({
      color: 0x1e355e,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -7,
      polygonOffsetUnits: -7,
    })
  );
  lensDot.position.set(0.115, phoneH * 0.438, phoneD / 2 + 0.042);
  lensDot.renderOrder = 6;
  group.add(lensDot);

  return group;
}

function attachScreenOverlayToGlb(
  rawScene: THREE.Object3D,
  screenTexture: THREE.Texture | null
): THREE.Group {
  const wrapper = new THREE.Group();
  const model = rawScene.clone(true);

  const rawBox = new THREE.Box3().setFromObject(model);
  const rawSize = rawBox.getSize(new THREE.Vector3());

  if (rawSize.z > rawSize.y && rawSize.z >= rawSize.x) {
    model.rotation.x = -Math.PI / 2;
  } else if (rawSize.x > rawSize.y && rawSize.x >= rawSize.z) {
    model.rotation.z = Math.PI / 2;
  }
  model.updateMatrixWorld(true);

  const orientedBox = new THREE.Box3().setFromObject(model);
  const center = orientedBox.getCenter(new THREE.Vector3());
  const size = orientedBox.getSize(new THREE.Vector3());
  const targetHeight = 3.25;
  const scale = targetHeight / (size.y || 1);

  model.position.sub(center).multiplyScalar(scale);
  model.scale.multiplyScalar(scale);
  model.updateMatrixWorld(true);

  let cameraZAccum = 0;
  let cameraCount = 0;
  let screenCandidateBox: THREE.Box3 | null = null;
  let screenCandidateMesh: THREE.Mesh | null = null;

  model.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    const matName = Array.isArray(mesh.material)
      ? mesh.material.map((m) => m.name).join(' ')
      : mesh.material?.name || '';
    const id = `${mesh.name} ${matName}`.toLowerCase();

    const mBox = new THREE.Box3().setFromObject(mesh);
    const mCenter = mBox.getCenter(new THREE.Vector3());
    const mSize = mBox.getSize(new THREE.Vector3());

    if (/camera|lens|lidar|flash|bump|ring/.test(id)) {
      cameraZAccum += mCenter.z;
      cameraCount += 1;
    }

    if (
      /screen|display|oled|lcd|wallpaper|glass_front|front_glass/.test(id) ||
      (mSize.x > 1.0 && mSize.y > 2.1 && mSize.z < 0.08)
    ) {
      if (
        !screenCandidateBox ||
        mSize.x * mSize.y >
          screenCandidateBox.getSize(new THREE.Vector3()).x *
            screenCandidateBox.getSize(new THREE.Vector3()).y
      ) {
        screenCandidateBox = mBox;
        screenCandidateMesh = mesh;
      }
    }
  });

  if (cameraCount > 0 && cameraZAccum / cameraCount > 0.02) {
    model.rotation.y += Math.PI;
    model.updateMatrixWorld(true);
    if (screenCandidateMesh) {
      screenCandidateBox = new THREE.Box3().setFromObject(screenCandidateMesh);
    }
  }

  wrapper.add(model);

  const probePoints: [number, number][] = [
    [0, 0],
    [0, 0.7],
    [0, -0.7],
    [0.28, 0],
    [-0.28, 0],
  ];
  const raycaster = new THREE.Raycaster();
  let maxFrontZ = -Infinity;
  for (const [px, py] of probePoints) {
    raycaster.set(new THREE.Vector3(px, py, 5), new THREE.Vector3(0, 0, -1));
    const hits = raycaster.intersectObject(model, true);
    if (hits.length > 0 && hits[0].point.z > maxFrontZ) {
      maxFrontZ = hits[0].point.z;
    }
  }
  const finalBox = new THREE.Box3().setFromObject(model);
  const finalSize = finalBox.getSize(new THREE.Vector3());
  const frontZ = Number.isFinite(maxFrontZ) ? maxFrontZ : finalBox.max.z - 0.01;

  let scrW = finalSize.x * 0.895;
  let scrH = finalSize.y * 0.946;
  let scrX = 0;
  let scrY = 0;
  let scrZ = frontZ + 0.008;

  if (screenCandidateBox) {
    const sBox = screenCandidateBox as THREE.Box3;
    const sSize = sBox.getSize(new THREE.Vector3());
    const sCenter = sBox.getCenter(new THREE.Vector3());
    if (sSize.x > 0.8 && sSize.y > 1.8) {
      scrW = Math.min(sSize.x * 0.975, finalSize.x * 0.915);
      scrH = Math.min(sSize.y * 0.985, finalSize.y * 0.958);
      scrX = sCenter.x;
      scrY = sCenter.y;
      scrZ = Math.max(sBox.max.z, frontZ) + 0.008;
    }
  }

  if (screenTexture) {
    const img = screenTexture.image as { width?: number; height?: number } | undefined;
    const imgAspect = img?.width && img?.height ? img.width / img.height : 1177 / 2560;

    // toneMapped: false is critical so ACESFilmicToneMapping does not blur/wash UI whites & blacks
    const screenMat = new THREE.MeshBasicMaterial({
      map: screenTexture,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const screenPlane = new THREE.Mesh(
      createScreenPlaneGeometry(scrW, scrH, scrW * 0.145, imgAspect),
      screenMat
    );
    screenPlane.position.set(scrX, scrY, scrZ);
    screenPlane.renderOrder = 3;
    wrapper.add(screenPlane);

    const islandW = scrW * 0.285;
    const islandH = scrW * 0.082;
    const islandY = scrY + scrH * 0.463;

    const islandRim = new THREE.Mesh(
      createScreenPlaneGeometry(islandW + scrW * 0.012, islandH + scrW * 0.01, (islandH + scrW * 0.01) * 0.5),
      new THREE.MeshBasicMaterial({
        color: 0x1c1c22,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      })
    );
    islandRim.position.set(scrX, islandY, scrZ + 0.011);
    islandRim.renderOrder = 4;
    wrapper.add(islandRim);

    const island = new THREE.Mesh(
      createScreenPlaneGeometry(islandW, islandH, islandH * 0.5),
      new THREE.MeshBasicMaterial({
        color: 0x050507,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -6,
        polygonOffsetUnits: -6,
      })
    );
    island.position.set(scrX, islandY, scrZ + 0.013);
    island.renderOrder = 5;
    wrapper.add(island);

    const lensDot = new THREE.Mesh(
      new THREE.CircleGeometry(islandH * 0.24, 20),
      new THREE.MeshBasicMaterial({
        color: 0x1d3560,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -7,
        polygonOffsetUnits: -7,
      })
    );
    lensDot.position.set(scrX + islandW * 0.28, islandY, scrZ + 0.015);
    lensDot.renderOrder = 6;
    wrapper.add(lensDot);
  }

  return wrapper;
}

export const Phone3DViewer: React.FC<Phone3DViewerProps> = ({
  variant,
  entranceFrom,
  revealActive = true,
  fallbackImage,
  caption,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const resetRef = useRef<(() => void) | null>(null);
  const triggerEntranceRef = useRef<boolean>(revealActive);
  const [webglFailed, setWebglFailed] = useState(false);

  // Sync entrance trigger prop when preloader exits
  useEffect(() => {
    triggerEntranceRef.current = revealActive;
  }, [revealActive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let isVisible = true;
    let hasEntered = false;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    // Full crisp DPR up to 3 on Retina/mobile GPUs so screenshot text stays razor-sharp
    const targetDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 3);
    renderer.setPixelRatio(targetDpr);

    const width = container.clientWidth || 380;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmrem.dispose();

    // Dynamically fit entire tilted + levitating iPhone inside WebGL frustum on any aspect ratio
    const camera = new THREE.PerspectiveCamera(33, width / height, 0.1, 50);
    const computeSafeCameraZ = (w: number, h: number) => {
      const aspect = Math.max(0.42, w / Math.max(1, h));
      const halfV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const halfH = halfV * aspect;
      const requiredHalfH = 2.04;
      const requiredHalfW = 1.22;
      return Math.max(6.45, requiredHalfH / halfV, requiredHalfW / halfH);
    };
    let safeCamZ = computeSafeCameraZ(width, height);
    camera.position.set(0, 0.02, safeCamZ);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x160a14, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6f2, 1.55);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const crimsonRim = new THREE.DirectionalLight(0xff1e4d, 1.35);
    crimsonRim.position.set(-4, 2, -4);
    scene.add(crimsonRim);

    const coolRim = new THREE.DirectionalLight(0x38bdf8, 0.55);
    coolRim.position.set(4, -2, -3);
    scene.add(coolRim);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.rotateSpeed = 0.72;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.78;
    renderer.domElement.style.touchAction = 'pan-y';

    // Resting angled showcase pose
    const restRotX = 0.05;
    const restRotY = entranceFrom === 'right' ? -0.22 : 0.22;
    const restRotZ = entranceFrom === 'right' ? -0.09 : 0.08;

    // Centered 3D entrance pose so corners stay inside canvas bounds at all times
    const startPosX = entranceFrom === 'right' ? 0.22 : -0.22;
    const startRotY = entranceFrom === 'right' ? 0.52 : -0.52;
    const startRotZ = entranceFrom === 'right' ? -0.16 : 0.16;

    const phonePivot = new THREE.Group();
    if (prefersReducedMotion) {
      phonePivot.position.set(0, 0, 0);
      phonePivot.rotation.set(restRotX, restRotY, restRotZ);
      phonePivot.scale.setScalar(1);
    } else {
      phonePivot.position.set(startPosX, -0.08, 0);
      phonePivot.rotation.set(0.1, startRotY, startRotZ);
      phonePivot.scale.setScalar(0.88);
    }
    scene.add(phonePivot);

    let isDragging = false;
    let userRotated = false;
    controls.addEventListener('start', () => {
      isDragging = true;
      userRotated = true;
    });
    controls.addEventListener('end', () => {
      isDragging = false;
    });

    resetRef.current = () => {
      userRotated = false;
      camera.position.set(0, 0.02, safeCamZ);
      controls.target.set(0, 0, 0);
      controls.update();
      phonePivot.rotation.set(restRotX, restRotY, restRotZ);
    };

    const mountPhoneMesh = async () => {
      const assets = getCached3DAssets() || (await preloadAlpanAssets());
      if (disposed) return;

      const rawTex = variant === 'bot' ? assets.botTexture : assets.serversTexture;
      let screenTex: THREE.Texture | null = null;
      if (rawTex) {
        screenTex = rawTex.clone();
        screenTex.colorSpace = THREE.SRGBColorSpace;
        screenTex.generateMipmaps = true;
        // LinearMipmapNearestFilter preserves sharp UI typography without trilinear blur
        screenTex.minFilter = THREE.LinearMipmapNearestFilter;
        screenTex.magFilter = THREE.LinearFilter;
        screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        screenTex.needsUpdate = true;
      }

      const phoneModel = assets.gltf
        ? attachScreenOverlayToGlb(assets.gltf.scene, screenTex)
        : buildProceduralIphone17Pro(screenTex);

      phonePivot.add(phoneModel);
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      renderer.render(scene, camera);
    };

    mountPhoneMesh();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 380;
      const h = container.clientHeight || 520;
      const nextDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 3);
      renderer.setPixelRatio(nextDpr);
      safeCamZ = computeSafeCameraZ(w, h);
      camera.aspect = w / h;
      camera.position.set(0, 0.02, safeCamZ);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = entry?.isIntersecting ?? true;
        if (isVisible) {
          hasEntered = true;
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(container);

    const clock = new THREE.Clock();
    let entranceProgress = prefersReducedMotion ? 1 : 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        timeoutId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 8);
    };

    const animate = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (isVisible && !document.hidden) {
        const shouldArrive =
          prefersReducedMotion || (triggerEntranceRef.current && hasEntered);

        if (shouldArrive) {
          if (entranceProgress < 1) {
            entranceProgress = Math.min(1, entranceProgress + delta * 1.15);
            const ease = 1 - Math.pow(1 - entranceProgress, 3.4);
            const arcCurve = Math.sin(entranceProgress * Math.PI);

            phonePivot.position.x = THREE.MathUtils.lerp(startPosX, 0, ease);
            phonePivot.position.y =
              THREE.MathUtils.lerp(-0.08, 0, ease) + arcCurve * 0.06;
            phonePivot.position.z = arcCurve * 0.14;

            phonePivot.scale.setScalar(THREE.MathUtils.lerp(0.88, 1, ease));

            if (!isDragging && !userRotated) {
              phonePivot.rotation.x = THREE.MathUtils.lerp(0.1, restRotX, ease);
              phonePivot.rotation.y = THREE.MathUtils.lerp(startRotY, restRotY, ease);
              phonePivot.rotation.z = THREE.MathUtils.lerp(startRotZ, restRotZ, ease);
            }
          } else {
            const scrollInfluence =
              entranceFrom === 'right'
                ? Math.min(window.scrollY / 900, 1) * -0.09
                : 0;
            const bobY =
              !isDragging && !prefersReducedMotion
                ? Math.sin(elapsed * 0.85) * 0.026 +
                  Math.cos(elapsed * 0.42) * 0.008
                : 0;

            phonePivot.position.x = THREE.MathUtils.damp(
              phonePivot.position.x,
              0,
              3.2,
              delta
            );
            phonePivot.position.y = THREE.MathUtils.damp(
              phonePivot.position.y,
              bobY,
              3.0,
              delta
            );
            phonePivot.position.z = THREE.MathUtils.damp(
              phonePivot.position.z,
              0,
              3.2,
              delta
            );

            const nextScale = THREE.MathUtils.damp(
              phonePivot.scale.x,
              1,
              3.6,
              delta
            );
            phonePivot.scale.setScalar(nextScale);

            if (!isDragging && !userRotated) {
              const idleYaw = prefersReducedMotion
                ? 0
                : Math.sin(elapsed * 0.58) * 0.07;
              phonePivot.rotation.x = THREE.MathUtils.damp(
                phonePivot.rotation.x,
                restRotX + (prefersReducedMotion ? 0 : Math.cos(elapsed * 0.5) * 0.018),
                2.8,
                delta
              );
              phonePivot.rotation.y = THREE.MathUtils.damp(
                phonePivot.rotation.y,
                restRotY + idleYaw + scrollInfluence,
                2.8,
                delta
              );
              phonePivot.rotation.z = THREE.MathUtils.damp(
                phonePivot.rotation.z,
                restRotZ + scrollInfluence * 0.25,
                2.8,
                delta
              );
            }
          }
        }

        controls.update();
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      observer.disconnect();
      controls.dispose();
      envTexture.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [variant, entranceFrom]);

  return (
    <div
      className={`group relative flex h-[430px] w-full items-center justify-center overflow-visible sm:h-[580px] lg:h-[670px] ${className}`}
    >
      {/* Ambient aura + soft floor shadow behind the angled phone */}
      <div
        className="pointer-events-none absolute h-80 w-80 rounded-full blur-3xl sm:h-[450px] sm:w-[450px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255,18,62,0.34) 0%, rgba(56,189,248,0.12) 48%, transparent 76%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-6 h-10 w-48 rounded-full bg-black/80 blur-xl sm:w-64"
        aria-hidden="true"
      />

      {webglFailed ? (
        <div
          className="relative flex h-[390px] w-[200px] items-center justify-center overflow-hidden rounded-[36px] border-4 border-zinc-700 bg-black shadow-[0_30px_70px_rgba(0,0,0,0.95)] sm:h-[490px] sm:w-[250px]"
          style={{
            transform:
              entranceFrom === 'right'
                ? 'rotate(-9deg) scale(1)'
                : 'rotate(9deg) scale(1)',
          }}
        >
          <img
            src={fallbackImage}
            alt={caption}
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : (
        <div
          ref={containerRef}
          className="relative z-10 -mx-3 -my-3 h-[calc(100%+1.5rem)] w-[calc(100%+1.5rem)] cursor-grab overflow-visible active:cursor-grabbing sm:-mx-6 sm:-my-5 sm:h-[calc(100%+2.5rem)] sm:w-[calc(100%+3rem)]"
          aria-label={caption}
        />
      )}

      {!webglFailed && (
        <button
          type="button"
          onClick={() => resetRef.current?.()}
          className="absolute right-2 bottom-2 z-20 inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-white/15 bg-black/60 p-2 text-white/75 opacity-0 backdrop-blur-md transition group-hover:opacity-100 hover:border-white/35 hover:text-white"
          aria-label="Сбросить ракурс 3D-модели"
          title="Сбросить ракурс"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
