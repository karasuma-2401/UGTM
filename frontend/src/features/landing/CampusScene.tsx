import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import campusPhoto from '../../../assets/background_campus.jpg';
import { campusViews } from './campusJourney';
import { createCampusWalkers } from './campusWalkers';
import { createCampusCinemaTour } from './campusTour';
import { CampusLoading } from './CampusLoading';
import { captureCampusDaylight } from './campusDaylight';
import {
  CAMPUS_OVERVIEW_FOV,
  campusFramePoints,
  frameCampusOverview,
} from './campusFraming';

export interface CinemaShotInfo {
  index: number;
  total: number;
  title: string;
  subtitle: string;
}
let campusAsset: Promise<THREE.Group> | undefined;
function loadCampus() {
  campusAsset ??= new GLTFLoader()
    .loadAsync('/models/uit-campus.glb')
    .then((gltf) => gltf.scene)
    .catch((error) => {
      campusAsset = undefined;
      throw error;
    });
  return campusAsset;
}

export default function CampusScene({
  view = 0,
  resetKey = 0,
  interactive = false,
  desktopDrag = true,
  zoomStep = 0,
  visitors = [],
  serverTime,
  walking = true,
  touring = false,
  onViewChange,
  onShotChange,
  onInteractStart,
  onReady,
}: {
  view?: number;
  resetKey?: number;
  interactive?: boolean;
  desktopDrag?: boolean;
  zoomStep?: number;
  visitors?: string[];
  serverTime?: number;
  walking?: boolean;
  touring?: boolean;
  onViewChange?: (index: number) => void;
  onShotChange?: (shot: CinemaShotInfo | null) => void;
  onInteractStart?: () => void;
  onReady?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<{
    select: (index: number, key: number) => void;
    tour: (enabled: boolean) => void;
    zoom: (steps: number) => void;
    controls: OrbitControls;
    presence: (ids: string[], time?: number) => void;
    motion: (enabled: boolean) => void;
  } | null>(null);
  const appliedZoomStep = useRef(0);
  const readyCallback = useRef(onReady);
  const viewCallback = useRef(onViewChange);
  const shotCallback = useRef(onShotChange);
  const interactCallback = useRef(onInteractStart);
  const [finePointer, setFinePointer] = useState(
    () => typeof window !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches,
  );
  useEffect(() => {
    const query = matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setFinePointer(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    readyCallback.current = onReady;
    viewCallback.current = onViewChange;
    shotCallback.current = onShotChange;
    interactCallback.current = onInteractStart;
  }, [onReady, onViewChange, onShotChange, onInteractStart]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const directOrbit = interactive || (desktopDrag && finePointer);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    const element: HTMLDivElement = container;
    let disposed = false,
      visible = false,
      frame = 0;
    let renderer: THREE.WebGLRenderer | undefined;
    let reflections: THREE.WebGLCubeRenderTarget | undefined;
    let controls: OrbitControls | undefined;
    let observer: ResizeObserver | undefined;
    let targetPosition: THREE.Vector3 | null = new THREE.Vector3(...campusViews[0].position);
    const targetLook = new THREE.Vector3(...campusViews[0].target);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAMPUS_OVERVIEW_FOV, 1, 0.25, 700);
    if (reduced.matches) {
      camera.position.copy(targetPosition);
    } else {
      camera.position.set(
        targetPosition.x - 18,
        targetPosition.y + 18,
        targetPosition.z + 32,
      );
    }
    const fill = new THREE.HemisphereLight('#dbeaff', '#808468', 1.35);
    const sun = new THREE.DirectionalLight('#fff0d7', 3.05);
    sun.position.set(-88, 83, 45);
    sun.castShadow = true;
    const shadowSize = innerWidth < 700 ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.left = -100;
    sun.shadow.camera.right = 100;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    sun.shadow.camera.far = 260;
    sun.shadow.normalBias = 0.035;
    sun.shadow.bias = -0.00015;
    scene.add(fill, sun);
    // Soft contact shadow below the cutaway. Direct sun shadows stay on
    // the model, where buildings and trees are close to the receiving surface.
    const shadowGeometry = new THREE.PlaneGeometry(1, 1, 24, 24);
    const shadowVertices = shadowGeometry.attributes.position;
    const shadowColors = [];
    for (let i = 0; i < shadowVertices.count; i++) {
      const radius = 2 * Math.hypot(shadowVertices.getX(i), shadowVertices.getY(i));
      shadowColors.push(1, 1, 1, 1 - THREE.MathUtils.smoothstep(radius, 0.22, 1));
    }
    shadowGeometry.setAttribute('color', new THREE.Float32BufferAttribute(shadowColors, 4));
    const shadow = new THREE.Mesh(
      shadowGeometry,
      new THREE.MeshBasicMaterial({
        color: '#48463c',
        vertexColors: true,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    // Real 3D sunlit sky dome + horizon mist skirt used exclusively during
    // intimate cinema flycam shots so buildings sit in an atmospheric world
    // rather than floating against a flat CSS box.
    const cinemaSkyMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uOpacity: { value: 0 },
      },
      vertexShader: `varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `varying vec3 vDir;
        uniform float uOpacity;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 horizon = vec3(0.94, 0.92, 0.87);
          vec3 midSky = vec3(0.57, 0.77, 0.91);
          vec3 zenith = vec3(0.24, 0.49, 0.79);
          vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, h));
          col = mix(col, zenith, smoothstep(0.24, 0.92, h));
          vec3 sunDir = normalize(vec3(-88.0, 83.0, 45.0));
          float sunAmt = max(dot(d, sunDir), 0.0);
          col += vec3(1.0, 0.92, 0.74) * (pow(sunAmt, 14.0) * 0.28 + pow(sunAmt, 180.0) * 0.55);
          gl_FragColor = vec4(col, uOpacity);
        }`,
    });
    const cinemaSky = new THREE.Mesh(new THREE.SphereGeometry(360, 32, 20), cinemaSkyMaterial);
    cinemaSky.visible = false;
    scene.add(cinemaSky);

    const cinemaHorizonMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uOpacity: { value: 0 },
      },
      vertexShader: `varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `varying vec2 vPos;
        uniform float uOpacity;
        void main() {
          float r = length(vPos);
          vec3 nearGrass = vec3(0.56, 0.65, 0.49);
          vec3 farMist = vec3(0.92, 0.91, 0.87);
          vec3 col = mix(nearGrass, farMist, smoothstep(55.0, 210.0, r));
          float alpha = (1.0 - smoothstep(230.0, 355.0, r)) * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }`,
    });
    const cinemaHorizon = new THREE.Mesh(new THREE.CircleGeometry(360, 48), cinemaHorizonMaterial);
    cinemaHorizon.rotation.x = -Math.PI / 2;
    cinemaHorizon.position.y = -0.35;
    cinemaHorizon.visible = false;
    scene.add(cinemaHorizon);

    const cinemaFog = new THREE.FogExp2('#e4ecee', 0.0021);
    const defaultSunColor = new THREE.Color('#fff0d7');
    const cinemaSunColor = new THREE.Color('#ffe4b8');
    const walkers = createCampusWalkers(scene);
    const tour = createCampusCinemaTour();
    let tourRunning = false;
    let flightView = false;
    let tourPhase = 0;
    let tourChapter = -1;
    let tourShotIndex = -1;
    let tourEntryElapsed = 1;
    let entryFov = CAMPUS_OVERVIEW_FOV;
    let entryOffsetX = 0,
      entryOffsetY = 0;
    let selectedView = -1;
    let selectedKey = -1;
    let framing: THREE.Vector3[] = [];
    let overview = true;
    let overviewNeedsFit = true;
    let viewportWidth = 1,
      viewportHeight = 1;
    let reducedTourTimer: ReturnType<typeof setTimeout> | undefined;
    const tourPosition = new THREE.Vector3();
    const tourTarget = new THREE.Vector3();
    const entryPosition = new THREE.Vector3();
    const entryTarget = new THREE.Vector3();
    const gimbalPosition = new THREE.Vector3();
    const gimbalTarget = new THREE.Vector3();
    let gimbalInitialized = false;
    let walkingEnabled = true;
    let timeOffset = 0;
    let frozenTime = Date.now() / 1000;
    const clock = new THREE.Timer();
    clock.connect(document);
    function setCinemaAtmosphere(immersive: number, progress: number | null, whip = 0) {
      const active = immersive > 0.01;
      cinemaSky.visible = active;
      cinemaHorizon.visible = active;
      cinemaSkyMaterial.uniforms.uOpacity.value = immersive;
      cinemaHorizonMaterial.uniforms.uOpacity.value = immersive;
      shadow.visible = immersive < 0.85;
      if (active) {
        cinemaFog.density = 0.0021 * immersive;
        scene.fog = cinemaFog;
        sun.color.copy(defaultSunColor).lerp(cinemaSunColor, immersive);
        sun.intensity = 3.05 + 0.25 * immersive;
        fill.intensity = 1.35 + 0.15 * immersive;
      } else {
        scene.fog = null;
        sun.color.copy(defaultSunColor);
        sun.intensity = 3.05;
        fill.intensity = 1.35;
      }
      if (progress === null) {
        delete element.dataset.cinemaTour;
        element.style.removeProperty('--tour-progress');
        element.style.removeProperty('--tour-whip');
      } else {
        element.dataset.cinemaTour = 'true';
        element.style.setProperty('--tour-progress', `${(progress * 100).toFixed(2)}%`);
        element.style.setProperty('--tour-whip', whip.toFixed(3));
      }
    }
    function tourAspectFov(baseFov: number) {
      const aspect = viewportWidth / Math.max(1, viewportHeight);
      if (aspect >= 1.35) return baseFov;
      const scale = Math.min(1.42, 1.35 / Math.max(0.65, aspect));
      return THREE.MathUtils.radToDeg(
        2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov) / 2) * scale),
      );
    }
    function setRenderSize(width: number, height: number) {
      if (
        renderer &&
        (renderer.domElement.style.width !== `${width}px` ||
          renderer.domElement.style.height !== `${height}px`)
      )
        renderer.setSize(width, height);
    }
    function resetViewport() {
      camera.clearViewOffset();
      camera.aspect = viewportWidth / viewportHeight;
      camera.updateProjectionMatrix();
      setRenderSize(viewportWidth, viewportHeight);
      if (renderer) {
        renderer.domElement.style.left = '0px';
        renderer.domElement.style.top = '0px';
      }
    }
    function beginManualView() {
      targetPosition = null;
      flightView = false;
      tourRunning = false;
      tourShotIndex = -1;
      gimbalInitialized = false;
      camera.up.set(0, 1, 0);
      shotCallback.current?.(null);
      setCinemaAtmosphere(0, null);
      interactCallback.current?.();
      if (!overview || !renderer) return;
      // Convert the expanded overview into the fixed interaction viewport without
      // moving a single pixel. Auto-fitting after a dolly would cancel the zoom.
      const offsetX =
        (camera.view?.enabled ? camera.view.offsetX : 0) -
        (parseFloat(renderer.domElement.style.left) || 0);
      const offsetY =
        (camera.view?.enabled ? camera.view.offsetY : 0) -
        (parseFloat(renderer.domElement.style.top) || 0);
      resetViewport();
      camera.setViewOffset(
        viewportWidth,
        viewportHeight,
        offsetX,
        offsetY,
        viewportWidth,
        viewportHeight,
      );
      overview = false;
    }
    function render() {
      frame = 0;
      if (disposed || !visible || document.hidden || !renderer || !controls) {
        clearTimeout(reducedTourTimer);
        reducedTourTimer = undefined;
        return;
      }
      if (!tourRunning || !reduced.matches) {
        clearTimeout(reducedTourTimer);
        reducedTourTimer = undefined;
      }
      clock.update();
      const delta = clock.getDelta();
      const dt = Math.min(delta, 0.05);
      const amount = reduced.matches ? 1 : 1 - Math.exp(-5 * dt);
      if (flightView && framing.length && (tourRunning || overviewNeedsFit)) {
        if (tourRunning && !reduced.matches)
          tourPhase = (tourPhase + (dt * 1000) / tour.totalMs) % 1;
        const pose = tour.sample(tourPhase, tourPosition, tourTarget);
        tourEntryElapsed = Math.min(1, tourEntryElapsed + dt / 0.7);
        const blend = reduced.matches
          ? 1
          : tourEntryElapsed ** 3 * (tourEntryElapsed * (tourEntryElapsed * 6 - 15) + 10);
        if (!gimbalInitialized || reduced.matches) {
          gimbalPosition.copy(tourPosition);
          gimbalTarget.copy(tourTarget);
          gimbalInitialized = true;
        } else {
          // Matched fluid-head cinema gimbal damping on both position and gaze.
          gimbalPosition.lerp(tourPosition, 1 - Math.exp(-14 * dt));
          gimbalTarget.lerp(tourTarget, 1 - Math.exp(-10 * dt));
        }
        camera.position.copy(entryPosition).lerp(gimbalPosition, blend);
        controls.target.copy(entryTarget).lerp(gimbalTarget, blend);
        camera.up.set(0, 1, 0);
        camera.lookAt(controls.target);
        const targetFov = tourAspectFov(pose.fov);
        camera.fov = THREE.MathUtils.lerp(entryFov, targetFov, blend);
        const nextOffsetX = THREE.MathUtils.lerp(entryOffsetX, 0, blend);
        const nextOffsetY = THREE.MathUtils.lerp(entryOffsetY, 0, blend);
        if (Math.abs(nextOffsetX) > 0.05 || Math.abs(nextOffsetY) > 0.05) {
          camera.setViewOffset(
            viewportWidth,
            viewportHeight,
            nextOffsetX,
            nextOffsetY,
            viewportWidth,
            viewportHeight,
          );
        } else {
          camera.clearViewOffset();
          camera.aspect = viewportWidth / viewportHeight;
          camera.updateProjectionMatrix();
        }
        setCinemaAtmosphere(pose.immersive * blend, tourPhase, reduced.matches ? 0 : pose.whip * blend);
        overviewNeedsFit = false;
        if (tourRunning && reduced.matches && !reducedTourTimer)
          reducedTourTimer = setTimeout(() => {
            reducedTourTimer = undefined;
            tourPhase = pose.nextPhase;
            requestRender();
          }, pose.remainingMs);
        if (pose.view !== tourChapter) {
          tourChapter = pose.view;
          viewCallback.current?.(pose.view);
        }
        if (pose.shotIndex !== tourShotIndex) {
          tourShotIndex = pose.shotIndex;
          shotCallback.current?.({
            index: pose.shotIndex,
            total: pose.shotCount,
            title: pose.title,
            subtitle: pose.subtitle,
          });
        }
      } else if (targetPosition) {
        camera.position.lerp(targetPosition, amount);
        controls.target.lerp(targetLook, amount);
        if (camera.position.distanceTo(targetPosition) < 0.03) targetPosition = null;
      }
      // The flight owns the camera until the viewer pauses or takes control.
      const changed = tourRunning ? false : controls.update();
      if (overview && !tourRunning && (changed || overviewNeedsFit || targetPosition)) {
        const size = frameCampusOverview(
          camera,
          framing,
          viewportWidth,
          viewportHeight,
          Math.min(viewportWidth, innerWidth - 10),
        );
        setRenderSize(size.width, size.height);
        const bounds = element.getBoundingClientRect();
        const left = THREE.MathUtils.clamp(
          bounds.left + bounds.width / 2 - size.width / 2,
          5,
          innerWidth - size.width - 5,
        );
        renderer.domElement.style.left = `${left - bounds.left}px`;
        renderer.domElement.style.top = `${viewportHeight - size.height}px`;
        overviewNeedsFit = false;
      }
      const animateWalkers = walkingEnabled && !reduced.matches;
      walkers.update(
        animateWalkers ? (Date.now() + timeOffset) / 1000 : frozenTime,
        animateWalkers,
      );
      renderer.render(scene, camera);
      // Static when reduced motion is requested; controls and resizes request a fresh frame.
      if (
        (changed && !reduced.matches) ||
        targetPosition ||
        (walkers.count > 0 && animateWalkers) ||
        (tourRunning && !reduced.matches)
      )
        requestRender();
    }
    function requestRender() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    async function initialize() {
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
          powerPreference: 'low-power',
        });
        renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.25 : 1.7));
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.95;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.domElement.setAttribute('aria-hidden', 'true');
        renderer.domElement.addEventListener('webglcontextlost', contextLost);
        element.appendChild(renderer.domElement);
        controls = new OrbitControls(camera, renderer.domElement);
        controls.target.copy(targetLook);
        controls.enableZoom = true;
        controls.zoomSpeed = 0.8;
        controls.minDistance = 35;
        controls.maxDistance = 450;
        controls.enablePan = false;
        controls.enableDamping = !reduced.matches;
        controls.dampingFactor = 0.08;
        controls.minPolarAngle = 0.08;
        controls.maxPolarAngle = 1.35;
        controls.enabled = false;
        controls.addEventListener('start', beginManualView);
        controls.addEventListener('change', requestRender);
        controller.current = {
          controls,
          zoom(steps) {
            beginManualView();
            const distance = camera.position.distanceTo(controls!.target);
            const next = THREE.MathUtils.clamp(
              distance * 0.8 ** steps,
              controls!.minDistance,
              controls!.maxDistance,
            );
            camera.position
              .sub(controls!.target)
              .multiplyScalar(next / distance)
              .add(controls!.target);
            controls!.update();
            requestRender();
          },
          tour(enabled) {
            if (enabled === tourRunning) return;
            tourRunning = enabled;
            targetPosition = null;
            controls!.enableDamping = !enabled && !reduced.matches;
            if (enabled) {
              overview = false;
              flightView = true;
              delete element.dataset.buildingView;
              controls!.minDistance = 7;
              controls!.maxPolarAngle = Math.PI - 0.08;
              entryPosition.copy(camera.position);
              entryTarget.copy(controls!.target);
              entryFov = camera.fov;
              entryOffsetX =
                (camera.view?.enabled ? camera.view.offsetX : 0) -
                (parseFloat(renderer!.domElement.style.left) || 0);
              entryOffsetY =
                (camera.view?.enabled ? camera.view.offsetY : 0) -
                (parseFloat(renderer!.domElement.style.top) || 0);
              resetViewport();
              gimbalInitialized = false;
              tourEntryElapsed = 0;
              clock.reset();
            }
            requestRender();
          },
          presence(ids, time) {
            walkers.setVisitors(ids);
            if (time !== undefined) timeOffset = time - Date.now();
            requestRender();
          },
          motion(enabled) {
            walkingEnabled = enabled;
            frozenTime = (Date.now() + timeOffset) / 1000;
            requestRender();
          },
          select(index, key) {
            // Chapter labels follow the running curve; only a user selection interrupts it.
            if (tourRunning && key === selectedKey) return;
            if (selectedView === index && selectedKey === key) return;
            selectedView = index;
            selectedKey = key;
            tourRunning = false;
            flightView = false;
            tourShotIndex = -1;
            gimbalInitialized = false;
            camera.up.set(0, 1, 0);
            shotCallback.current?.(null);
            setCinemaAtmosphere(0, null);
            const selected = campusViews[index] ?? campusViews[0];
            const returningToOverview = !overview && !selected.detailFov;
            overview = !selected.detailFov;
            if (selected.detailFov) element.dataset.buildingView = 'true';
            else delete element.dataset.buildingView;
            overviewNeedsFit = overview;
            if (!overview) {
              resetViewport();
              camera.fov = selected.detailFov ?? CAMPUS_OVERVIEW_FOV;
              camera.updateProjectionMatrix();
            }
            controls!.enableDamping = !reduced.matches;
            controls!.minDistance = selected.detailFov ? 7 : 35;
            controls!.maxPolarAngle = selected.detailFov ? Math.PI / 2 + 0.12 : 1.35;
            tourPhase = tour.phaseForView(index);
            tourChapter = index;
            targetPosition = new THREE.Vector3(...selected.position);
            targetLook.set(selected.target[0], selected.target[1], selected.target[2]);
            // The parcel can straddle the near plane at a courtyard viewpoint.
            // Fit its silhouette only after the camera is back outside the grounds.
            if (returningToOverview) {
              camera.position.copy(targetPosition);
              controls!.target.copy(targetLook);
            }
            requestRender();
          },
        };
        observer = new ResizeObserver(() => {
          if (!renderer) return;
          const { width, height } = element.getBoundingClientRect();
          if (!width || !height) return;
          viewportWidth = width;
          viewportHeight = height;
          resetViewport();
          overviewNeedsFit = true;
          if (overview && !flightView) {
            const selected = campusViews[selectedView] ?? campusViews[0];
            targetPosition = new THREE.Vector3(...selected.position);
          }
          requestRender();
        });
        observer.observe(element);
        const asset = await loadCampus();
        if (disposed) return;
        const model = asset.clone(true);
        model.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.castShadow = true;
            object.receiveShadow = true;
          }
        });
        scene.add(model);
        framing = campusFramePoints(model);
        const bounds = new THREE.Box3().setFromPoints(framing);
        const size = bounds.getSize(new THREE.Vector3());
        bounds.getCenter(shadow.position);
        shadow.position.y = bounds.min.y - 0.9;
        shadow.scale.set(size.x * 1.18, size.z * 1.18, 1);
        reflections = captureCampusDaylight(renderer, scene, model);
        overviewNeedsFit = true;
        setStatus('ready');
        readyCallback.current?.();
        requestRender();
      } catch {
        if (!disposed) setStatus('error');
      }
    }
    function contextLost(event: Event) {
      event.preventDefault();
      visible = false;
      setStatus('error');
      cancelAnimationFrame(frame);
    }
    let initialized = false;
    const intersection = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.isIntersecting && !visible) clock.reset();
        visible = entry.isIntersecting;
        if (visible && !initialized) {
          initialized = true;
          void initialize();
        }
        requestRender();
      },
      { rootMargin: '150px' },
    );
    intersection.observe(element);
    document.addEventListener('visibilitychange', requestRender);
    function syncMotion() {
      if (controls) controls.enableDamping = !reduced.matches && !tourRunning;
      if (tourRunning) resetViewport();
      frozenTime = (Date.now() + timeOffset) / 1000;
      requestRender();
    }
    reduced.addEventListener('change', syncMotion);
    return () => {
      disposed = true;
      clock.dispose();
      cancelAnimationFrame(frame);
      clearTimeout(reducedTourTimer);
      intersection.disconnect();
      observer?.disconnect();
      document.removeEventListener('visibilitychange', requestRender);
      reduced.removeEventListener('change', syncMotion);
      controls?.dispose();
      controller.current = null;
      shadow.geometry.dispose();
      cinemaSky.geometry.dispose();
      cinemaSkyMaterial.dispose();
      cinemaHorizon.geometry.dispose();
      cinemaHorizonMaterial.dispose();
      walkers.dispose();
      sun.shadow.dispose();
      scene.fog = null;
      scene.environment = null;
      reflections?.dispose();
      (shadow.material as THREE.Material).dispose();
      renderer?.domElement.removeEventListener('webglcontextlost', contextLost);
      renderer?.dispose();
      renderer?.domElement.remove();
      // GLB geometries/materials remain cached for subsequent route visits.
    };
  }, []);

  useEffect(() => {
    controller.current?.select(view, resetKey);
  }, [view, resetKey, status]);
  useEffect(() => {
    controller.current?.tour(touring);
  }, [touring, status]);
  useEffect(() => {
    if (!controller.current) return;
    controller.current.controls.enabled = directOrbit;
    controller.current.controls.enableZoom = interactive;
  }, [directOrbit, interactive, status]);
  useEffect(() => {
    if (!controller.current) return;
    const steps = zoomStep - appliedZoomStep.current;
    if (steps) controller.current.zoom(steps);
    appliedZoomStep.current = zoomStep;
  }, [zoomStep, status]);
  useEffect(() => {
    controller.current?.presence(visitors, serverTime);
  }, [visitors, serverTime, status]);
  useEffect(() => {
    controller.current?.motion(walking);
  }, [walking, status]);

  return (
    <div
      ref={host}
      className={`campus-scene ${directOrbit ? 'is-interactive' : ''} ${interactive ? 'is-zoom-locked' : ''}`}
      role={status === 'ready' ? 'img' : undefined}
      aria-busy={status === 'loading'}
      aria-label={
        status === 'ready'
          ? `Mô hình tham chiếu khuôn viên UIT: ${campusViews[view]?.name ?? 'Cổng A'}`
          : undefined
      }
    >
      {status === 'error' && (
        <img
          className="campus-fallback"
          src={campusPhoto}
          alt="Tòa nhà E, Trường Đại học Công nghệ Thông tin"
        />
      )}
      {status === 'error' && (
        <span className="campus-status">Ảnh khuôn viên · 3D chưa khả dụng trên thiết bị này</span>
      )}
      {status === 'loading' && <CampusLoading />}
    </div>
  );
}
