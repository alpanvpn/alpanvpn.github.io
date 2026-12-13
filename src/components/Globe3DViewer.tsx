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

/* Детализированные контуры материков и береговой линии */
function isEarthLand(lat: number, lon: number): boolean {
  // Пиренейский полуостров
  if (lat >= 36 && lat <= 43.8 && lon >= -9.5 && lon <= 3.2) return true;
  // Франция и Бенилюкс
  if (lat >= 43 && lat <= 51.4 && lon >= -4.5 && lon <= 8.2) return true;
  // Британские острова и Ирландия
  if (lat >= 50.1 && lat <= 58.6 && lon >= -6.2 && lon <= 1.8) return true;
  if (lat >= 51.5 && lat <= 55.3 && lon >= -10.5 && lon <= -5.5) return true;
  // Италия и Апеннины
  if (lat >= 37.8 && lat <= 46.5 && lon >= 7.5 && lon <= 18.4) {
    if (lat >= 43.8 || (lon >= 9.2 && lon <= 16.5 && Math.abs(lon - (12.5 + (42 - lat) * 0.55)) < 2.2)) {
      return true;
    }
  }
  // Центральная и Восточная Европа + Балканы
  if (lat >= 37.5 && lat <= 55.5 && lon >= 8.0 && lon <= 45.0) {
    if (lat >= 40.5 || lon >= 19.5) return true;
  }
  // Скандинавия (Норвегия, Швеция, Финляндия)
  if (lat >= 55.4 && lat <= 71.1 && lon >= 4.8 && lon <= 31.5) {
    if (lat <= 63 || lon >= 12.0) return true;
  }
  // Исландия
  if (lat >= 63.4 && lat <= 66.5 && lon >= -24.0 && lon <= -13.5) return true;
  // Европейская часть РФ и Сибирь / Азия
  if (lat >= 42 && lat <= 73.5 && lon >= 28 && lon <= 142) {
    if (lat <= 68.5 || (lon >= 68 && lon <= 112)) return true;
  }
  // Чукотка / Дальний Восток
  if (lat >= 51 && lat <= 69 && lon > 142 && lon <= 176) return true;
  // Турция и Кавказ
  if (lat >= 36.2 && lat <= 43.5 && lon >= 26 && lon <= 49) return true;
  // Аравийский полуостров
  if (lat >= 12.6 && lat <= 32.5 && lon >= 34.5 && lon <= 59.5) return true;
  // Иран / Средняя Азия
  if (lat >= 25.5 && lat <= 42 && lon >= 48 && lon <= 76) return true;
  // Индия и Шри-Ланка
  if (lat >= 8.0 && lat <= 33 && lon >= 68 && lon <= 89) {
    const halfSpan = Math.max(1.5, ((lat - 7) / 25) * 10);
    if (Math.abs(lon - 78.5) <= halfSpan) return true;
  }
  // Китай и Юго-Восточная Азия
  if (lat >= 19 && lat <= 43 && lon >= 89 && lon <= 123) return true;
  if (lat >= 1.5 && lat < 21 && lon >= 97 && lon <= 109) return true;
  // Корея и Япония
  if (lat >= 34.5 && lat <= 41.5 && lon >= 125.5 && lon <= 129.5) return true;
  if (lat >= 31 && lat <= 45.2 && lon >= 130 && lon <= 145.5) return true;
  // Малайзия / Индонезия
  if (lat >= -8.5 && lat <= 6.2 && lon >= 95.5 && lon <= 120) return true;

  // Африка
  if (lat >= 14 && lat <= 36.8 && lon >= -17.2 && lon <= 51.0) {
    if (lat <= 34.5 || lon <= 12.5 || lon >= 30) return true;
  }
  if (lat >= 4 && lat < 14 && lon >= -16 && lon <= 49) return true;
  if (lat >= -34.8 && lat < 4 && lon >= 9.0 && lon <= 41.0) {
    const eastEdge = 39 - Math.max(0, -15 - lat) * 0.45;
    const westEdge = lat > -15 ? 11.5 : 14.5 + (-15 - lat) * 0.25;
    if (lon >= westEdge && lon <= eastEdge) return true;
  }
  // Мадагаскар
  if (lat >= -25.5 && lat <= -12 && lon >= 43.2 && lon <= 50.4) return true;

  // Северная Америка
  if (lat >= 49 && lat <= 70 && lon >= -166 && lon <= -55) {
    if (lat <= 62 || lon >= -138) return true;
  }
  if (lat >= 28 && lat < 49 && lon >= -125 && lon <= -67) return true;
  if (lat >= 14 && lat < 28 && lon >= -112 && lon <= -86) {
    if (lon <= -96 || lat >= 18) return true;
  }
  // Гренландия
  if (lat >= 60 && lat <= 82.5 && lon >= -53 && lon <= -18) return true;

  // Южная Америка
  if (lat >= -54 && lat <= 11.5 && lon >= -81 && lon <= -35) {
    if (lat >= -5 && lon >= -79) return true;
    if (lat < -5 && lat >= -26 && lon >= -71 && lon <= -35 - (lat + 5) * -0.45) return true;
    if (lat < -26 && lon >= -73 && lon <= -52 - (-26 - lat) * 0.55) return true;
  }

  // Австралия и Новая Зеландия
  if (lat >= -38.5 && lat <= -11.5 && lon >= 113.5 && lon <= 153.5) return true;
  if (lat >= -46.8 && lat <= -34.5 && lon >= 166.5 && lon <= 178.5) return true;

  return false;
}

function isCoastlineNeighbor(lat: number, lon: number): boolean {
  const step = 2.1;
  return (
    !isEarthLand(lat + step, lon) ||
    !isEarthLand(lat - step, lon) ||
    !isEarthLand(lat, lon + step) ||
    !isEarthLand(lat, lon - step)
  );
}

function createCrispDotTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 3, 32, 32, 29);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.38, 'rgba(255, 232, 240, 0.94)');
    grad.addColorStop(0.72, 'rgba(255, 92, 132, 0.32)');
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
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.5)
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
    const computeSafeGlobeZ = (w: number, h: number) => {
      const aspect = Math.max(0.6, w / Math.max(1, h));
      const halfV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const halfH = halfV * aspect;
      const requiredHalfSpan = 1.98; // covers sphere + orbitRing2 (1.82) + halo margin
      return Math.max(6.48, requiredHalfSpan / halfV, requiredHalfSpan / halfH);
    };
    camera.position.set(0, 0.16, computeSafeGlobeZ(width, height));

    const ambientLight = new THREE.AmbientLight(0x3a1020, 1.45);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffccd9, 1.65);
    keyLight.position.set(3.5, 4.2, 5.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff123e, 2.35);
    rimLight.position.set(-4.5, -2.0, -2.5);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.65;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.82;
    renderer.domElement.style.touchAction = 'pan-y';

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const radius = 1.5;

    // 1. Объёмная сфера-основа
    const coreGeom = new THREE.SphereGeometry(radius * 0.976, 64, 64);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x16070f,
      roughness: 0.68,
      metalness: 0.22,
    });
    globeGroup.add(new THREE.Mesh(coreGeom, coreMat));

    // 2. Тонкая высокоточная сетка координат
    const wireGeom = new THREE.SphereGeometry(radius * 0.986, 36, 18);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xff4d72,
      wireframe: true,
      transparent: true,
      opacity: 0.11,
    });
    globeGroup.add(new THREE.Mesh(wireGeom, wireMat));

    // Экватор и параллель Европы
    const equatorRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.992, 0.0035, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0xff6b8b,
        transparent: true,
        opacity: 0.26,
      })
    );
    equatorRing.rotation.x = Math.PI / 2;
    globeGroup.add(equatorRing);

    // 3. Световой Fresnel-ореол атмосферы
    const atmosphereGeom = new THREE.SphereGeometry(radius * 1.022, 56, 56);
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
          float rim = pow(1.0 - ndotv, 2.35);
          gl_FragColor = vec4(uColor, clamp(rim * 0.9, 0.0, 0.78));
        }
      `,
    });
    globeGroup.add(new THREE.Mesh(atmosphereGeom, atmosphereMat));

    // 4. Плотная детализированная матрица Земли (~5600 точек с чёткой береговой линией)
    const totalCandidates = isSoftwareGl ? 3200 : 5800;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const positionsList: number[] = [];
    const colorsList: number[] = [];

    const cCoastWhite = new THREE.Color(0xffffff);
    const cLandBright = new THREE.Color(0xffb4c6);
    const cLandDeep = new THREE.Color(0xff4d72);
    const cOceanFaint = new THREE.Color(0x521226);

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
      if (!land && i % 4 !== 0) continue;

      const v = latLonToVec3(lat, normLon, radius * 1.004);
      positionsList.push(v.x, v.y, v.z);

      if (land) {
        const coast = isCoastlineNeighbor(lat, normLon);
        const col = coast ? cCoastWhite : i % 2 === 0 ? cLandBright : cLandDeep;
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
      size: 0.048,
      map: dotTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    globeGroup.add(new THREE.Points(dotsGeom, dotsMat));

    // 5. Две орбитальные дуги вокруг планеты для глубины
    const orbitRing1 = new THREE.Mesh(
      new THREE.RingGeometry(radius * 1.14, radius * 1.148, 128),
      new THREE.MeshBasicMaterial({
        color: 0xff4d72,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    orbitRing1.rotation.set(Math.PI * 0.41, 0.26, 0);
    globeGroup.add(orbitRing1);

    const orbitRing2 = new THREE.Mesh(
      new THREE.RingGeometry(radius * 1.21, radius * 1.215, 128),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    orbitRing2.rotation.set(-Math.PI * 0.32, -0.35, 0.2);
    globeGroup.add(orbitRing2);

    // 6. Фоновая сеть межсерверных соединений внутри Европы
    const meshPairs: [string, string][] = [
      ['fi', 'se'],
      ['se', 'nl'],
      ['nl', 'de'],
      ['de', 'pl'],
      ['nl', 'fr'],
      ['pl', 'fi'],
    ];
    meshPairs.forEach(([aId, bId]) => {
      const a = GLOBE_ROUTE_COORDS[aId];
      const b = GLOBE_ROUTE_COORDS[bId];
      if (!a || !b) return;
      const pA = latLonToVec3(a.lat, a.lon, radius * 1.015);
      const pB = latLonToVec3(b.lat, b.lon, radius * 1.015);
      const mid = pA.clone().add(pB).multiplyScalar(0.5).normalize().multiplyScalar(radius * 1.06);
      const c = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const g = new THREE.TubeGeometry(c, 20, 0.005, 6, false);
      const m = new THREE.MeshBasicMaterial({
        color: 0xff8da5,
        transparent: true,
        opacity: 0.28,
      });
      globeGroup.add(new THREE.Mesh(g, m));
    });

    // 7. Точка отправления (Вы) с маяком и все европейские узлы с кольцами
    const originVec = latLonToVec3(ORIGIN_COORD.lat, ORIGIN_COORD.lon, radius * 1.022);
    const originPin = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    originPin.position.copy(originVec);
    globeGroup.add(originPin);

    const originHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.056, 0.075, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      })
    );
    originHalo.position.copy(originVec).multiplyScalar(1.006);
    originHalo.lookAt(originVec.clone().multiplyScalar(2));
    globeGroup.add(originHalo);

    const cityMarkers: Record<string, THREE.Mesh> = {};
    const clickableMeshes: THREE.Mesh[] = [];
    const activeHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.07, 0.104, 36),
      new THREE.MeshBasicMaterial({
        color: 0xff2e58,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
      })
    );
    globeGroup.add(activeHalo);

    Object.values(GLOBE_ROUTE_COORDS).forEach((city) => {
      const pos = latLonToVec3(city.lat, city.lon, radius * 1.022);
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.044, 18, 18),
        new THREE.MeshBasicMaterial({
          color: city.id === selectedIdRef.current ? 0xff123e : 0xffb3c4,
        })
      );
      pin.position.copy(pos);
      pin.userData = { cityId: city.id };
      globeGroup.add(pin);

      // Небольшой поверхностный маяк-кольцо под каждым узлом
      const cityRing = new THREE.Mesh(
        new THREE.RingGeometry(0.052, 0.066, 24),
        new THREE.MeshBasicMaterial({
          color: 0xff7a98,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.42,
        })
      );
      cityRing.position.copy(pos).multiplyScalar(1.005);
      cityRing.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(cityRing);

      cityMarkers[city.id] = pin;
      clickableMeshes.push(pin);
    });

    // 8. Яркая двойная дуга активного маршрута и два бегущих пакета
    let routeCurve: THREE.QuadraticBezierCurve3 | null = null;
    let routeTube: THREE.Mesh | null = null;
    let routeGlowTube: THREE.Mesh | null = null;

    const pulseBead1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const pulseBead2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xff9bb1 })
    );
    globeGroup.add(pulseBead1);
    globeGroup.add(pulseBead2);

    let targetRotY = 0;
    let targetRotX = 0.55;

    const focusOnCity = (cityId: string) => {
      const target = GLOBE_ROUTE_COORDS[cityId] || GLOBE_ROUTE_COORDS.se;

      Object.entries(cityMarkers).forEach(([id, mesh]) => {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        if (id === target.id) {
          mat.color.setHex(0xff123e);
          mesh.scale.setScalar(1.36);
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
      if (routeGlowTube) {
        routeGlowTube.geometry.dispose();
        (routeGlowTube.material as THREE.Material).dispose();
        globeGroup.remove(routeGlowTube);
      }

      const start = originVec.clone();
      const end = latLonToVec3(target.lat, target.lon, radius * 1.022);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dist = start.distanceTo(end);
      mid.normalize().multiplyScalar(radius + 0.16 + dist * 0.34);

      routeCurve = new THREE.QuadraticBezierCurve3(start, mid, end);

      const tubeGeom = new THREE.TubeGeometry(routeCurve, 48, 0.015, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0xff2f60,
        transparent: true,
        opacity: 0.98,
      });
      routeTube = new THREE.Mesh(tubeGeom, tubeMat);
      globeGroup.add(routeTube);

      const glowGeom = new THREE.TubeGeometry(routeCurve, 48, 0.032, 8, false);
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xff123e,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      routeGlowTube = new THREE.Mesh(glowGeom, glowMat);
      globeGroup.add(routeGlowTube);

      const midLat = (ORIGIN_COORD.lat + target.lat) * 0.5;
      const midLon = (ORIGIN_COORD.lon + target.lon) * 0.5;
      const thetaMid = (midLon + 180) * (Math.PI / 180);
      targetRotY = Math.PI * 0.5 - thetaMid;
      targetRotX = THREE.MathUtils.clamp((midLat - 12) * (Math.PI / 180) * 0.72, 0.35, 0.78);
    };

    focusOnCity(selectedIdRef.current);
    rebuildRouteRef.current = focusOnCity;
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
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.5)
      );
      camera.aspect = w / h;
      camera.position.set(0, 0.16, computeSafeGlobeZ(w, h));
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

        if (!prefersReducedMotion) {
          orbitRing1.rotation.z = elapsed * 0.08;
          orbitRing2.rotation.z = -elapsed * 0.06;
        }

        if (routeCurve && !prefersReducedMotion) {
          const t1 = (elapsed * 0.44) % 1;
          const t2 = (elapsed * 0.44 + 0.5) % 1;
          pulseBead1.position.copy(routeCurve.getPoint(t1));
          pulseBead2.position.copy(routeCurve.getPoint(t2));
          pulseBead1.visible = true;
          pulseBead2.visible = true;
          const haloPulse = 1 + Math.sin(elapsed * 3.0) * 0.16;
          activeHalo.scale.setScalar(haloPulse);
        } else if (routeCurve) {
          pulseBead1.visible = false;
          pulseBead2.visible = false;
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
      className={`relative flex h-[310px] w-full items-center justify-center overflow-visible sm:h-[390px] lg:h-[440px] ${className}`}
    >
      {/* Атмосферная подсветка позади планеты */}
      <div
        className="pointer-events-none absolute h-64 w-64 rounded-full blur-3xl sm:h-80 sm:w-80"
        style={{
          background:
            'radial-gradient(circle, rgba(255,18,62,0.34) 0%, rgba(160,12,50,0.16) 55%, transparent 78%)',
        }}
        aria-hidden="true"
      />

      {webglFailed ? (
        <div className="liquid-glass flex h-60 w-60 flex-col items-center justify-center rounded-full border border-[#FF123E]/45 p-6 text-center">
          <div className="font-display text-lg font-bold text-white">Сеть ALPAN</div>
          <p className="mt-1 text-xs text-white/70">
            {GLOBE_ROUTE_COORDS[selectedCityId]?.label ?? 'Европа'} · VLESS REALITY
          </p>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="relative z-10 -mx-3 -my-3 h-[calc(100%+1.5rem)] w-[calc(100%+1.5rem)] cursor-grab overflow-visible active:cursor-grabbing"
          aria-label="Интерактивный 3D-глобус маршрутов ALPAN VPN"
        />
      )}
    </div>
  );
};
