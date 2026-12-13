import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export interface GlobeCityCoord {
  id: string;
  label: string;
  lat: number;
  lon: number;
}

export const GLOBE_ROUTE_COORDS: Record<string, GlobeCityCoord> = {
  fi: { id: 'fi', label: 'Хельсинки', lat: 60.17, lon: 24.94 },
  se: { id: 'se', label: 'Стокгольм', lat: 59.33, lon: 18.07 },
  pl: { id: 'pl', label: 'Варшава', lat: 52.23, lon: 21.01 },
  nl: { id: 'nl', label: 'Амстердам', lat: 52.37, lon: 4.9 },
  de: { id: 'de', label: 'Франкфурт', lat: 50.11, lon: 8.68 },
  fr: { id: 'fr', label: 'Париж', lat: 48.86, lon: 2.35 },
};

const ORIGIN_COORD = { lat: 55.75, lon: 37.62 };

interface Globe3DViewerProps {
  selectedCityId: string;
  onSelectCity?: (cityId: string) => void;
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

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/* Оценка попадания точки (lat, lon) на материки для красивого контура Земли */
function isEarthLand(lat: number, lon: number): boolean {
  // Европа и Скандинавия
  if (lat >= 36 && lat <= 71 && lon >= -10 && lon <= 42) {
    if (lat < 43 && lon < -1 && lon > -9) return true; // Испания/Португалия
    if (lat >= 50 && lat <= 59 && lon >= -8 && lon <= 2) return true; // Великобритания
    if (lat >= 55 && lat <= 71 && lon >= 5 && lon <= 32) return true; // Скандинавия
    if (lat >= 43 && lat <= 56 && lon >= -4 && lon <= 42) return true; // Центральная и Вост. Европа
    if (lat >= 38 && lat <= 45 && lon >= 7 && lon <= 28) return true; // Италия/Балканы
  }
  // Евразия / Азия
  if (lat >= 24 && lat <= 74 && lon > 42 && lon <= 142) {
    if (lat <= 68 || lon <= 128) return true;
  }
  if (lat >= 8 && lat <= 32 && lon >= 68 && lon <= 122) return true; // Индия / ЮВА
  if (lat >= 31 && lat <= 45 && lon >= 130 && lon <= 145) return true; // Япония
  // Африка
  if (lat >= 12 && lat <= 36 && lon >= -17 && lon <= 50) return true;
  if (lat >= -34 && lat < 12 && lon >= 9 && lon <= 42) {
    if (lat >= -18 || (lon >= 14 && lon <= 34)) return true;
  }
  // Северная Америка
  if (lat >= 25 && lat <= 70 && lon >= -165 && lon <= -55) {
    if (lat <= 60 || lon >= -140) return true;
  }
  if (lat >= 10 && lat < 25 && lon >= -108 && lon <= -78) return true;
  // Южная Америка
  if (lat >= -52 && lat <= 11 && lon >= -80 && lon <= -35) {
    if (lat >= -22 || lon >= -74) return true;
  }
  // Австралия
  if (lat >= -39 && lat <= -11 && lon >= 113 && lon <= 153) return true;
  // Гренландия
  if (lat >= 60 && lat <= 82 && lon >= -52 && lon <= -18) return true;
  return false;
}

function createCrispDotTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.42, 'rgba(255, 230, 238, 0.92)');
    grad.addColorStop(0.75, 'rgba(255, 110, 145, 0.35)');
    grad.addColorStop(1, 'rgba(255, 18, 62, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const Globe3DViewer: React.FC<Globe3DViewerProps> = ({
  selectedCityId,
  onSelectCity,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedIdRef = useRef(selectedCityId);
  const onSelectCityRef = useRef(onSelectCity);
  const rebuildRouteRef = useRef<((cityId: string) => void) | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    onSelectCityRef.current = onSelectCity;
  }, [onSelectCity]);

  useEffect(() => {
    selectedIdRef.current = selectedCityId;
    rebuildRouteRef.current?.(selectedCityId);
  }, [selectedCityId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let isVisible = true;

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
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 360;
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
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.25, 5.15);

    // Освещение сферы, чтобы планета имела чёткий объём и не была плоским чёрным кругом
    const ambientLight = new THREE.AmbientLight(0x3a1020, 1.4);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffb8ca, 1.5);
    keyLight.position.set(3.5, 4.0, 5.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff123e, 2.2);
    rimLight.position.set(-4.5, -2.0, -2.5);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.65;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.8;
    renderer.domElement.style.touchAction = 'pan-y';

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const radius = 1.48;

    // 1. Объёмная тёмно-рубиновая сфера-основа (не плоский чёрный круг!)
    const coreGeom = new THREE.SphereGeometry(radius * 0.975, 48, 48);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x1a0811,
      roughness: 0.72,
      metalness: 0.18,
    });
    globeGroup.add(new THREE.Mesh(coreGeom, coreMat));

    // 2. Тонкая сетка меридианов и параллелей для 3D-читаемости сферы
    const wireGeom = new THREE.SphereGeometry(radius * 0.988, 22, 14);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xff4d72,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    globeGroup.add(new THREE.Mesh(wireGeom, wireMat));

    // 3. Корректный FrontSide Fresnel-ореол по краю планеты
    const atmosphereGeom = new THREE.SphereGeometry(radius * 1.02, 48, 48);
    const atmosphereMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(0xff2a5d) },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float ndotv = max(0.0, dot(normalize(vNormal), normalize(vViewPos)));
          float rim = pow(1.0 - ndotv, 2.4);
          gl_FragColor = vec4(uColor, clamp(rim * 0.85, 0.0, 0.75));
        }
      `,
    });
    globeGroup.add(new THREE.Mesh(atmosphereGeom, atmosphereMat));

    // 4. Яркие светящиеся точки с контурами материков
    const totalCandidates = isSoftwareGl ? 1900 : 2800;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const positionsList: number[] = [];
    const colorsList: number[] = [];

    const cLandBright = new THREE.Color(0xffffff);
    const cLandRose = new THREE.Color(0xff8da5);
    const cOceanFaint = new THREE.Color(0x6e1830);

    for (let i = 0; i < totalCandidates; i++) {
      const y = 1 - (i / (totalCandidates - 1)) * 2;
      const rSlice = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * rSlice;
      const z = Math.sin(theta) * rSlice;

      const lat = Math.asin(THREE.MathUtils.clamp(y, -1, 1)) * (180 / Math.PI);
      const lon = Math.atan2(z, -x) * (180 / Math.PI) - 180;
      const normLon = ((lon + 540) % 360) - 180;

      const land = isEarthLand(lat, normLon);
      // Показываем плотные яркие точки на суше и редкие фоновые точки на океане
      if (!land && i % 3 !== 0) continue;

      const v = latLonToVec3(lat, normLon, radius * 1.005);
      positionsList.push(v.x, v.y, v.z);

      if (land) {
        const col = i % 3 === 0 ? cLandBright : cLandRose;
        colorsList.push(col.r, col.g, col.b);
      } else {
        colorsList.push(cOceanFaint.r, cOceanFaint.g, cOceanFaint.b);
      }
    }

    const dotTexture = createCrispDotTexture();
    const dotsGeom = new THREE.BufferGeometry();
    dotsGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(positionsList), 3)
    );
    dotsGeom.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(colorsList), 3)
    );

    const dotsMat = new THREE.PointsMaterial({
      size: 0.072,
      map: dotTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    globeGroup.add(new THREE.Points(dotsGeom, dotsMat));

    // 5. Тонкие орбитальные кольца
    const ring1 = new THREE.Mesh(
      new THREE.RingGeometry(radius * 1.15, radius * 1.162, 96),
      new THREE.MeshBasicMaterial({
        color: 0xff4d72,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring1.rotation.set(Math.PI * 0.4, 0.28, 0);
    globeGroup.add(ring1);

    // 6. Точка отправления (Вы) и узлы серверов Европы
    const originVec = latLonToVec3(ORIGIN_COORD.lat, ORIGIN_COORD.lon, radius * 1.02);
    const originPin = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    originPin.position.copy(originVec);
    globeGroup.add(originPin);

    const cityMarkers: Record<string, THREE.Mesh> = {};
    const clickableMeshes: THREE.Mesh[] = [];
    const activeHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.068, 0.1, 32),
      new THREE.MeshBasicMaterial({
        color: 0xff2e58,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
      })
    );
    globeGroup.add(activeHalo);

    Object.values(GLOBE_ROUTE_COORDS).forEach((city) => {
      const pos = latLonToVec3(city.lat, city.lon, radius * 1.02);
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 16, 16),
        new THREE.MeshBasicMaterial({
          color: city.id === selectedIdRef.current ? 0xff123e : 0xffb3c4,
        })
      );
      pin.position.copy(pos);
      pin.userData = { cityId: city.id };
      globeGroup.add(pin);
      cityMarkers[city.id] = pin;
      clickableMeshes.push(pin);
    });

    // 7. Яркая дуга маршрута и бегущий сигнал
    let routeCurve: THREE.QuadraticBezierCurve3 | null = null;
    let routeTube: THREE.Mesh | null = null;
    const pulseBead = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    globeGroup.add(pulseBead);

    let targetRotY = 0;
    let targetRotX = 0.55;

    const focusOnCity = (cityId: string) => {
      const target = GLOBE_ROUTE_COORDS[cityId] || GLOBE_ROUTE_COORDS.se;

      Object.entries(cityMarkers).forEach(([id, mesh]) => {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        if (id === target.id) {
          mat.color.setHex(0xff123e);
          mesh.scale.setScalar(1.38);
          activeHalo.position.copy(mesh.position).multiplyScalar(1.008);
          activeHalo.lookAt(mesh.position.clone().multiplyScalar(2));
        } else {
          mat.color.setHex(0xffb3c4);
          mesh.scale.setScalar(1);
        }
      });

      if (routeTube) {
        routeTube.geometry.dispose();
        (routeTube.material as THREE.Material).dispose();
        globeGroup.remove(routeTube);
      }

      const start = originVec.clone();
      const end = latLonToVec3(target.lat, target.lon, radius * 1.02);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dist = start.distanceTo(end);
      mid.normalize().multiplyScalar(radius + 0.18 + dist * 0.34);

      routeCurve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const tubeGeom = new THREE.TubeGeometry(routeCurve, 40, 0.018, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0xff3b69,
        transparent: true,
        opacity: 0.96,
      });
      routeTube = new THREE.Mesh(tubeGeom, tubeMat);
      globeGroup.add(routeTube);

      // Корректный разворот Европы и выбранного маршрута строго к зрителю (+Z)
      const midLat = (ORIGIN_COORD.lat + target.lat) * 0.5;
      const midLon = (ORIGIN_COORD.lon + target.lon) * 0.5;
      const thetaMid = (midLon + 180) * (Math.PI / 180);
      targetRotY = Math.PI * 0.5 - thetaMid;
      targetRotX = THREE.MathUtils.clamp((midLat - 12) * (Math.PI / 180) * 0.72, 0.35, 0.78);
    };

    focusOnCity(selectedIdRef.current);
    rebuildRouteRef.current = focusOnCity;

    // Сразу выставляем камеру лицом на Европу без стартового прыжка
    globeGroup.rotation.set(targetRotX, targetRotY, 0);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 6) {
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData?.cityId as string | undefined;
        if (hitId) {
          onSelectCityRef.current?.(hitId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let isDragging = false;
    controls.addEventListener('start', () => {
      isDragging = true;
    });
    controls.addEventListener('end', () => {
      isDragging = false;
    });

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const clock = new THREE.Clock();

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
        if (!isDragging) {
          const gentleSweep = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.34) * 0.16;
          globeGroup.rotation.y = THREE.MathUtils.damp(
            globeGroup.rotation.y,
            targetRotY + gentleSweep,
            2.6,
            delta
          );
          globeGroup.rotation.x = THREE.MathUtils.damp(
            globeGroup.rotation.x,
            targetRotX,
            2.6,
            delta
          );
        }

        if (routeCurve && !prefersReducedMotion) {
          const t = (elapsed * 0.48) % 1;
          pulseBead.position.copy(routeCurve.getPoint(t));
          pulseBead.visible = true;
          const haloPulse = 1 + Math.sin(elapsed * 3.2) * 0.16;
          activeHalo.scale.setScalar(haloPulse);
        } else if (routeCurve) {
          pulseBead.visible = false;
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      observer.disconnect();
      controls.dispose();
      dotTexture.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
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
  }, []);

  return (
    <div
      className={`relative flex h-[245px] w-full items-center justify-center sm:h-[360px] lg:h-[420px] ${className}`}
    >
      {/* Яркая атмосферная подсветка позади планеты */}
      <div
        className="pointer-events-none absolute h-64 w-64 rounded-full blur-3xl sm:h-80 sm:w-80"
        style={{
          background:
            'radial-gradient(circle, rgba(255,18,62,0.34) 0%, rgba(160,12,50,0.16) 55%, transparent 78%)',
        }}
        aria-hidden="true"
      />

      {webglFailed ? (
        <div className="liquid-glass flex h-56 w-56 flex-col items-center justify-center rounded-full border border-[#FF123E]/45 p-6 text-center">
          <div className="font-display text-lg font-bold text-white">Сеть ALPAN</div>
          <p className="mt-1 text-xs text-white/70">
            {GLOBE_ROUTE_COORDS[selectedCityId]?.label ?? 'Европа'} · VLESS REALITY
          </p>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing"
          aria-label="Интерактивный 3D-глобус маршрутов ALPAN VPN"
        />
      )}
    </div>
  );
};
