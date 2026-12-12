import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import {
  BACKGROUND_FRAG,
  BACKGROUND_VERT,
  EMBLEM_FRAG,
  EMBLEM_VERT,
  ORB_FRAG,
  ORB_VERT,
  ORB_W_FRAG,
  ORB_W_VERT,
  ORBIT_RING_FRAG,
  ORBIT_RING_VERT,
  PORTAL_FRAG,
} from '../webgl/shaders.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function createFallbackEnvTexture() {
  const data = new Uint8Array(64 * 32 * 4);
  for (let y = 0; y < 32; y++) {
    const v = y / 31;
    const lum = Math.round(16 + Math.pow(Math.sin(v * Math.PI), 2) * 210);
    for (let x = 0; x < 64; x++) {
      const idx = (y * 64 + x) * 4;
      const band = Math.sin((x / 64) * Math.PI * 6) * 65;
      const c = Math.max(0, Math.min(255, lum + band));
      data[idx] = c;
      data[idx + 1] = c;
      data[idx + 2] = Math.min(255, c + 6);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, 64, 32, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

export default function WebGLStage({
  scrollStateRef,
  audioLevelRef,
  orbitCardsRef,
  paused,
  reduceMotion,
  onReadyProgress,
}) {
  const canvasRef = useRef(null);
  const portalCanvasRef = useRef(null);
  const pausedRef = useRef(paused);
  const reduceMotionRef = useRef(reduceMotion);

  pausedRef.current = paused;
  reduceMotionRef.current = reduceMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    const portalCanvas = portalCanvasRef.current;
    if (!canvas || !portalCanvas) return undefined;

    let disposed = false;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;

    // Transparent portal overlay renderer sitting above the HTML #about section during the iris break!
    const portalRenderer = new THREE.WebGLRenderer({
      canvas: portalCanvas,
      antialias: true,
      alpha: true,
    });
    portalRenderer.setPixelRatio(dpr);
    portalRenderer.setSize(width, height, false);
    portalRenderer.setClearColor(0x000000, 0);

    const portalScene = new THREE.Scene();
    const portalCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const portalUniforms = {
      u_resolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      u_pxRatio: { value: dpr },
      u_portal: { value: 0 },
      u_time: { value: 0 },
    };
    const portalGeo = new THREE.PlaneGeometry(2, 2);
    const portalMat = new THREE.ShaderMaterial({
      uniforms: portalUniforms,
      vertexShader: BACKGROUND_VERT,
      fragmentShader: PORTAL_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    portalScene.add(new THREE.Mesh(portalGeo, portalMat));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    // Background folded silk shader
    const bgScene = new THREE.Scene();
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const bgUniforms = {
      u_resolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      u_pointer: { value: new THREE.Vector2(0.5, 0.5) },
      u_time: { value: 0 },
      u_reveal: { value: 1 },
      u_portal: { value: 0 },
      u_whiteBg: { value: 0 },
      u_bleed: { value: 0 },
      u_tunnel: { value: 0 },
      u_audioLevel: { value: 0 },
      u_audioPunch: { value: 0 },
      u_pxRatio: { value: dpr },
      u_pointerSpot: { value: 0 },
      u_wave: { value: new THREE.Vector3(0, 0, -1) },
    };
    const bgMat = new THREE.ShaderMaterial({
      uniforms: bgUniforms,
      vertexShader: BACKGROUND_VERT,
      fragmentShader: BACKGROUND_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    bgScene.add(new THREE.Mesh(bgGeo, bgMat));

    // Hero Orb (smaller ~330px silhouette at rest -> smooth geodesic dome on scroll)
    const fallbackEnv = createFallbackEnvTexture();
    const orbGeo = new THREE.IcosahedronGeometry(1.0, 20);
    const orbSharedUniforms = {
      u_envMap: { value: fallbackEnv },
      u_time: { value: 0 },
      u_soundIntensity: { value: 0 },
      u_beat: { value: 0 },
      u_smoothSphere: { value: 0 },
      u_alpha: { value: 1 },
      u_wireMix: { value: 0 },
      u_break: { value: 0 },
      u_tunnel: { value: 0 },
      u_pxRatio: { value: dpr },
      u_resolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      u_pointer: { value: new THREE.Vector2(0.5, 0.5) },
      u_pointerSpot: { value: 0 },
    };

    const orbSolidMat = new THREE.ShaderMaterial({
      uniforms: { ...orbSharedUniforms, u_isWirePass: { value: 0 } },
      vertexShader: ORB_VERT,
      fragmentShader: ORB_FRAG,
      transparent: true,
      depthWrite: true,
    });

    const orbWireMat = new THREE.ShaderMaterial({
      uniforms: { ...orbSharedUniforms, u_isWirePass: { value: 1 } },
      vertexShader: ORB_VERT,
      fragmentShader: ORB_FRAG,
      transparent: true,
      wireframe: true,
      depthWrite: false,
    });

    const orbSolidMesh = new THREE.Mesh(orbGeo, orbSolidMat);
    orbSolidMesh.renderOrder = 1;
    const orbWireMesh = new THREE.Mesh(orbGeo, orbWireMat);
    orbWireMesh.renderOrder = 2;

    // Curved spherical halftone 'W' emblem floating just proud of the orb front face
    const wEmblemGeo = new THREE.PlaneGeometry(0.96, 0.64, 28, 20);
    const wPos = wEmblemGeo.attributes.position;
    const wNorm = wEmblemGeo.attributes.normal;
    const wRadius = 1.135;
    for (let i = 0; i < wPos.count; i++) {
      const px = wPos.getX(i);
      const py = wPos.getY(i);
      const pz = Math.sqrt(Math.max(0.08, wRadius * wRadius - px * px - py * py));
      wPos.setXYZ(i, px, py, pz);
      const len = Math.hypot(px, py, pz) || 1;
      wNorm.setXYZ(i, px / len, py / len, pz / len);
    }
    wPos.needsUpdate = true;
    wNorm.needsUpdate = true;

    const wEmblemMat = new THREE.ShaderMaterial({
      uniforms: {
        u_time: { value: 0 },
        u_alpha: { value: 1 },
        u_beat: { value: 0 },
      },
      vertexShader: ORB_W_VERT,
      fragmentShader: ORB_W_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const wEmblemMesh = new THREE.Mesh(wEmblemGeo, wEmblemMat);
    wEmblemMesh.rotation.z = -0.04;
    wEmblemMesh.renderOrder = 3;

    const orbShellPivot = new THREE.Group();
    orbShellPivot.add(orbSolidMesh, orbWireMesh);

    const orbGroup = new THREE.Group();
    orbGroup.add(orbShellPivot, wEmblemMesh);
    scene.add(orbGroup);

    // Tilted rotating 3D glass orbital rings + anchor nodes for hero cards
    const heroAccentsGroup = new THREE.Group();
    scene.add(heroAccentsGroup);

    const orbitRig1 = new THREE.Group();
    const orbitRig2 = new THREE.Group();
    heroAccentsGroup.add(orbitRig1, orbitRig2);

    const ringGeo1 = new THREE.TorusGeometry(1.56, 0.034, 24, 144);
    const ringMat1 = new THREE.ShaderMaterial({
      uniforms: {
        u_time: { value: 0 },
        u_alpha: { value: 1 },
        u_speed: { value: 0.085 },
        u_phase: { value: 0.12 },
        u_beat: { value: 0 },
      },
      vertexShader: ORBIT_RING_VERT,
      fragmentShader: ORBIT_RING_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const ringMesh1 = new THREE.Mesh(ringGeo1, ringMat1);
    ringMesh1.renderOrder = 4;
    orbitRig1.add(ringMesh1);

    const ringGeo2 = new THREE.TorusGeometry(1.44, 0.022, 20, 128);
    const ringMat2 = new THREE.ShaderMaterial({
      uniforms: {
        u_time: { value: 0 },
        u_alpha: { value: 1 },
        u_speed: { value: 0.068 },
        u_phase: { value: 0.62 },
        u_beat: { value: 0 },
      },
      vertexShader: ORBIT_RING_VERT,
      fragmentShader: ORBIT_RING_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const ringMesh2 = new THREE.Mesh(ringGeo2, ringMat2);
    ringMesh2.renderOrder = 4;
    orbitRig2.add(ringMesh2);

    const orbitAnchor0 = new THREE.Object3D(); // AI Automation (Ring 1 top-right)
    const orbitAnchor1 = new THREE.Object3D(); // Creative & Content (Ring 2 left)
    const orbitAnchor2 = new THREE.Object3D(); // Digital Growth (Ring 2 right)
    const orbitAnchor3 = new THREE.Object3D(); // Pop-Culturization (Ring 1 bottom-right)
    orbitRig1.add(orbitAnchor0, orbitAnchor3);
    orbitRig2.add(orbitAnchor1, orbitAnchor2);
    const orbitAnchors = [orbitAnchor0, orbitAnchor1, orbitAnchor2, orbitAnchor3];
    const tmpAnchorProj = new THREE.Vector3();

    // Footer liquid-chrome emblem (pure envMap reflection, minimal diffuse fill)
    const emblemGroup = new THREE.Group();
    emblemGroup.visible = false;
    scene.add(emblemGroup);

    const keyLight = new THREE.DirectionalLight(0xfff1f2, 1.35);
    keyLight.position.set(2.5, 4, 4);
    const rimLight = new THREE.DirectionalLight(0xe11d48, 2.2);
    rimLight.position.set(-4, -1, 2);
    scene.add(keyLight, rimLight);

    const emblemUniforms = {
      u_envMap: { value: fallbackEnv },
      u_alpha: { value: 1 },
      u_hoverSpot: { value: 0 },
      u_pxRatio: { value: dpr },
      u_resolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      u_pointer: { value: new THREE.Vector2(0.5, 0.5) },
      u_pointerSpot: { value: 0 },
      u_audioLevel: { value: 0 },
      u_beat: { value: 0 },
    };

    const emblemSolidMat = new THREE.ShaderMaterial({
      uniforms: { ...emblemUniforms, u_isWirePass: { value: 0 } },
      vertexShader: EMBLEM_VERT,
      fragmentShader: EMBLEM_FRAG,
      transparent: true,
      depthWrite: true,
    });
    const emblemWireMat = new THREE.ShaderMaterial({
      uniforms: { ...emblemUniforms, u_isWirePass: { value: 1 } },
      vertexShader: EMBLEM_VERT,
      fragmentShader: EMBLEM_FRAG,
      wireframe: true,
      transparent: true,
      depthWrite: false,
    });
    let emblemHovered = false;
    let emblemHoverMix = 0;
    let pointerSpotTarget = 0;
    let pointerSpotMix = 0;
    let hasPointerMoved = false;

    let loadedEnvRT = null;
    let loadedEnvRaw = null;
    const emblemMatList = [emblemSolidMat, emblemWireMat];

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');

    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    const exrLoader = new EXRLoader();

    onReadyProgress?.(25);

    exrLoader.load(
      '/textures/hdr_map.exr',
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.mapping = THREE.EquirectangularReflectionMapping;
        loadedEnvRaw = tex;
        loadedEnvRT = pmrem.fromEquirectangular(tex);
        scene.environment = loadedEnvRT.texture;
        orbSharedUniforms.u_envMap.value = tex;
        emblemSolidMat.uniforms.u_envMap.value = tex;
        emblemWireMat.uniforms.u_envMap.value = tex;
        onReadyProgress?.(65);
      },
      undefined,
      () => onReadyProgress?.(65)
    );

    const applyEmblemScene = (gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      model.traverse((child) => {
        if (child.isMesh) {
          child.geometry.computeBoundingBox();
          child.geometry.computeBoundingSphere();
        }
      });
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 1.95 / maxDim;
      model.scale.setScalar(scale);
      model.position.sub(center.multiplyScalar(scale));

      const wireClones = [];
      model.traverse((child) => {
        if (child.isMesh) {
          child.material = emblemSolidMat;
          const wireMesh = new THREE.Mesh(child.geometry, emblemWireMat);
          wireMesh.scale.setScalar(1.003);
          wireClones.push({ parent: child.parent, mesh: wireMesh });
        }
      });
      wireClones.forEach(({ parent, mesh }) => parent.add(mesh));
      emblemGroup.add(model);
      onReadyProgress?.(100);
    };

    gltfLoader.load(
      '/models/w-emblem.glb',
      applyEmblemScene,
      undefined,
      () => {
        gltfLoader.load('/models/emblem.glb', applyEmblemScene, undefined, () => onReadyProgress?.(100));
      }
    );

    const pointerTarget = new THREE.Vector2(0.5, 0.5);
    const pointerCurrent = new THREE.Vector2(0.5, 0.5);
    let waveStart = -10;
    let activePress = null;
    const TAP_SLOP_PX = 8;
    const SCROLL_SLOP_PX = 4;
    const INTERACTIVE_SELECTOR =
      'a, button, input, textarea, select, label, [role="button"], [role="dialog"], .product-panel__media-wrap';

    // One-time initial landing beat + diagonal 360° spin constants
    const BEAT_TURN_TARGET = Math.PI * 2;
    const SPIN_SPEED = (266 * Math.PI) / 180;
    const SPIN_HYPOT = Math.hypot(-1299, 678);
    const SPIN_AXIS_Y = -1299 / SPIN_HYPOT;
    const SPIN_AXIS_X = 678 / SPIN_HYPOT;
    const SPIN_EASE_RATE = -Math.log(1 - 0.1) * 60;
    const BEAT_RISE_SEC = 0.25;
    const BEAT_RETRY_SEC = 2;

    let beatState = null;
    let nextBeatAt = 2.4;
    let initialBeatDone = false;
    let beatRotY = 0;
    let beatRotX = 0;

    const triggerOrbBeat = (nowSec) => {
      beatState = {
        speed: SPIN_SPEED / 2,
        from: nowSec,
        held: BEAT_TURN_TARGET / SPIN_SPEED,
        eased: 0,
        turned: 0,
      };
    };

    let clockElapsed = 0;

    const fineHoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    let lastTouchAt = 0;

    const markTouch = () => {
      lastTouchAt = performance.now();
      pointerSpotTarget = 0;
      emblemHovered = false;
    };

    const handleHoverChange = (e) => {
      if (!e.matches) markTouch();
    };

    const handlePointerMove = (e) => {
      if (e.pointerType === 'touch') {
        markTouch();
      } else if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
        const isSyntheticAfterTouch =
          (e.type === 'mousemove' || e.type === 'mouseenter' || !e.pointerType) &&
          performance.now() - lastTouchAt < 1000;
        if (fineHoverMq.matches && !isSyntheticAfterTouch) {
          pointerTarget.set(
            e.clientX / Math.max(1, window.innerWidth),
            1 - e.clientY / Math.max(1, window.innerHeight)
          );
          if (!hasPointerMoved || pointerSpotTarget === 0) {
            pointerCurrent.copy(pointerTarget);
          }
          hasPointerMoved = true;
          pointerSpotTarget = 1;
          emblemHovered = Boolean(e.target?.closest?.('.footer__emblem-stage'));
        }
      }

      if (activePress && e.pointerId === activePress.pointerId) {
        if (Math.hypot(e.clientX - activePress.x, e.clientY - activePress.y) > TAP_SLOP_PX) {
          activePress.moved = true;
        }
      }
    };

    const handlePointerLeave = () => {
      pointerSpotTarget = 0;
      emblemHovered = false;
    };

    const handlePointerDown = (e) => {
      if (e.pointerType === 'touch') {
        markTouch();
      }
      if (!e.isPrimary || (e.button !== undefined && e.button !== 0)) return;
      if (e.target?.closest?.(INTERACTIVE_SELECTOR)) {
        activePress = null;
        return;
      }
      activePress = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        scrollY: window.scrollY,
        moved: false,
        scrolled: false,
      };
    };

    const handlePointerUp = (e) => {
      if (e.pointerType === 'touch') {
        markTouch();
      }
      if (!activePress || e.pointerId !== activePress.pointerId) return;
      const press = activePress;
      activePress = null;

      if (press.moved || press.scrolled) return;
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > TAP_SLOP_PX) return;
      if (Math.abs(window.scrollY - press.scrollY) > SCROLL_SLOP_PX) return;
      if (e.target?.closest?.(INTERACTIVE_SELECTOR)) return;

      bgUniforms.u_wave.value.set(e.clientX, window.innerHeight - e.clientY, 0);
      waveStart = clockElapsed;
    };

    const handlePointerCancel = (e) => {
      if (activePress && e.pointerId === activePress.pointerId) {
        activePress = null;
      }
    };

    const handleWindowScroll = () => {
      if (activePress && Math.abs(window.scrollY - activePress.scrollY) > SCROLL_SLOP_PX) {
        activePress.scrolled = true;
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    document.documentElement.addEventListener('pointerenter', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);
    window.addEventListener('touchstart', markTouch, { passive: true });
    window.addEventListener('touchend', markTouch, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerCancel, { passive: true });
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    fineHoverMq.addEventListener?.('change', handleHoverChange);

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      portalRenderer.setPixelRatio(ratio);
      portalRenderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      bgUniforms.u_resolution.value.set(w * ratio, h * ratio);
      bgUniforms.u_pxRatio.value = ratio;
      portalUniforms.u_resolution.value.set(w * ratio, h * ratio);
      portalUniforms.u_pxRatio.value = ratio;
      orbSharedUniforms.u_resolution.value.set(w * ratio, h * ratio);
      orbSharedUniforms.u_pxRatio.value = ratio;
      emblemSolidMat.uniforms.u_resolution.value.set(w * ratio, h * ratio);
      emblemSolidMat.uniforms.u_pxRatio.value = ratio;
      emblemWireMat.uniforms.u_resolution.value.set(w * ratio, h * ratio);
      emblemWireMat.uniforms.u_pxRatio.value = ratio;
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let elapsed = 0;

    renderer.autoClear = false;
    renderer.setAnimationLoop(() => {
      const dt = Math.min(0.05, clock.getDelta());
      const isStatic = pausedRef.current || reduceMotionRef.current;
      if (!isStatic) {
        elapsed += dt;
      }
      clockElapsed = elapsed;

      const damp = 1 - Math.exp(-6 * dt);
      pointerCurrent.lerp(pointerTarget, damp);
      pointerSpotMix += (pointerSpotTarget - pointerSpotMix) * Math.min(1, dt * 8);

      bgUniforms.u_pointer.value.copy(pointerCurrent);
      bgUniforms.u_pointerSpot.value = pointerSpotMix;
      orbSharedUniforms.u_pointer.value.copy(pointerCurrent);
      orbSharedUniforms.u_pointerSpot.value = pointerSpotMix;
      emblemSolidMat.uniforms.u_pointer.value.copy(pointerCurrent);
      emblemWireMat.uniforms.u_pointer.value.copy(pointerCurrent);
      bgUniforms.u_time.value = elapsed;
      portalUniforms.u_time.value = elapsed;
      orbSharedUniforms.u_time.value = elapsed;
      wEmblemMat.uniforms.u_time.value = elapsed;
      ringMat1.uniforms.u_time.value = elapsed;
      ringMat2.uniforms.u_time.value = elapsed;

      const audioState = audioLevelRef?.current;
      const rawAudioVal = typeof audioState === 'number' ? audioState : audioState?.level || 0;
      const rawAudioBass = typeof audioState === 'number' ? audioState : audioState?.bass || 0;
      const rawAudioBeat = typeof audioState === 'number' ? audioState : audioState?.beat || 0;

      const audioVal = isStatic ? 0 : rawAudioVal;
      const audioBass = isStatic ? 0 : rawAudioBass;
      const audioBeat = isStatic ? 0 : rawAudioBeat;

      bgUniforms.u_audioLevel.value = audioVal;
      bgUniforms.u_audioPunch.value = audioVal * 1.4 + audioBeat * 0.45;
      const targetSound = isStatic
        ? 0.45
        : Math.max(0.45, audioBass * 2.5 + audioVal * 1.2 + 0.45);
      orbSharedUniforms.u_soundIntensity.value +=
        (targetSound - orbSharedUniforms.u_soundIntensity.value) * Math.min(1, dt * 10);

      emblemSolidMat.uniforms.u_audioLevel.value = audioVal;
      emblemWireMat.uniforms.u_audioLevel.value = audioVal;

      const waveAge = elapsed - waveStart;
      bgUniforms.u_wave.value.z = waveAge >= 0 && waveAge < 1.2 ? waveAge : -1;

      const st = scrollStateRef?.current || {
        progress: 0,
        heroToDome: 0,
        domePush: 0,
        tunnel: 0,
        portal: 0,
        aboutWhite: 0,
        footer: 0,
      };

      const domeGrow = st.heroToDome;
      const domePush = st.domePush || 0;
      const tunnelVal = st.tunnel || 0;
      const portalVal = st.portal;
      const portalActive = portalVal > 0.005 && portalVal < 0.995;

      bgUniforms.u_portal.value = portalVal;
      bgUniforms.u_whiteBg.value = st.aboutWhite;
      bgUniforms.u_tunnel.value = tunnelVal;
      portalUniforms.u_portal.value = portalActive ? portalVal : 0;
      portalCanvas.style.opacity = portalActive ? '1' : '0';

      const footerEnter = st.footer;
      const heroOrbVisible = (st.portalRaw ?? st.portal) < 0.98 && st.aboutWhite < 0.85 && st.progress < 0.35;
      const footerTerrainVisible = footerEnter > 0.01;
      const aspect = camera.aspect || 1;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const portraitFactor = 1 - smoothstep(0.65, 1.05, aspect);
      const desktopFactor = 1 - portraitFactor;
      const wideFactor = vw > 1440 ? (0.62 + 0.38 * smoothstep(1440, 1920, vw)) * desktopFactor : 0;
      const tallRoom = smoothstep(700, 900, vh);
      const largeOrbBoost = 1 + 0.16 * wideFactor * (0.55 + 0.45 * tallRoom);
      const desktopRestScale = Math.min(0.84, Math.max(0.66, aspect * 0.52));
      const mobileRestScale = Math.max(0.41, Math.min(0.50, aspect * 0.98)) * (vh < 630 ? 0.85 : vh < 680 ? 0.92 : 1);
      const restResponsiveScale = mobileRestScale * portraitFactor + desktopRestScale * desktopFactor;
      const domeResponsiveScale = restResponsiveScale + (1 - restResponsiveScale) * domePush;
      const narrowDesktopNudge = vw >= 900 && vw < 1024 ? smoothstep(1024, 900, vw) * desktopFactor * 0.14 : 0;
      const portraitShortLift = portraitFactor * smoothstep(720, 568, vh) * 0.25;
      const heroRestX =
        desktopFactor * (Math.min(1.02, Math.max(0.76, aspect * 0.60)) + 0.08 * wideFactor + narrowDesktopNudge);
      const heroRestY = portraitFactor * (0.80 + portraitShortLift) + desktopFactor * 0.05;
      const heroBlend = 1 - smoothstep(0.0, 0.62, domeGrow);
      const heroXOffset = heroRestX * heroBlend;
      const heroYOffset = heroRestY * heroBlend;
      const heroAccentAlpha =
        (1 - smoothstep(0.02, 0.42, domeGrow)) * (1 - smoothstep(0.0, 0.35, portalVal));

      // One-time initial beat + diagonal spin on load (no repeating periodic loop) + live song beat fusion
      const inHeroSection = heroOrbVisible && !footerTerrainVisible && st.progress < 0.18;
      let idleBeat = 0;
      if (!isStatic) {
        if (!initialBeatDone && elapsed >= nextBeatAt) {
          const canBeat = inHeroSection && !beatState && audioVal < 0.08 && !document.hidden;
          if (canBeat) {
            triggerOrbBeat(elapsed);
            initialBeatDone = true;
            nextBeatAt = Infinity;
          } else {
            nextBeatAt = elapsed + BEAT_RETRY_SEC;
          }
        }

        if (beatState) {
          const age = elapsed - beatState.from;
          const holding = age < beatState.held;
          const base = holding ? beatState.speed : 0;
          beatState.eased += (base - beatState.eased) * (1 - Math.exp(-SPIN_EASE_RATE * dt));
          const angularVel = base + beatState.eased;
          if (!holding && angularVel < 0.01) {
            beatState = null;
          } else {
            beatState.turned += angularVel * dt;
            const decay = Math.max(0, 1 - beatState.turned / BEAT_TURN_TARGET);
            const tRise = Math.min(1, age / BEAT_RISE_SEC);
            idleBeat = tRise * tRise * (3 - 2 * tRise) * decay;
            beatRotY += angularVel * dt * SPIN_AXIS_Y;
            beatRotX += angularVel * dt * SPIN_AXIS_X;
          }
        } else {
          // Gently relax any residual turn back to nearest clean front-facing alignment
          beatRotY *= Math.exp(-4 * dt);
          beatRotX *= Math.exp(-4 * dt);
        }
      } else {
        beatState = null;
        beatRotY = 0;
        beatRotX = 0;
      }

      const activeBeat = isStatic ? 0 : Math.min(1, Math.max(idleBeat, audioBeat));
      orbSharedUniforms.u_beat.value = activeBeat;
      wEmblemMat.uniforms.u_beat.value = activeBeat;
      ringMat1.uniforms.u_beat.value = activeBeat;
      ringMat2.uniforms.u_beat.value = activeBeat;
      emblemSolidMat.uniforms.u_beat.value = activeBeat;
      emblemWireMat.uniforms.u_beat.value = activeBeat;

      orbSharedUniforms.u_tunnel.value = tunnelVal;

      if (heroOrbVisible) {
        orbGroup.visible = true;
        // Smooth transition from hero centerpiece (right on desktop, upper-center on mobile) to centered dome
        const baseScale = (0.88 * largeOrbBoost) * desktopFactor + 0.96 * portraitFactor;
        const restScale = baseScale * restResponsiveScale;
        const domeScale = (0.76 + domeGrow * 0.16 + domePush * 2.75) * domeResponsiveScale;
        const scale = restScale + (domeScale - restScale) * smoothstep(0.0, 0.6, domeGrow);
        const beatScalePulse = 1 + activeBeat * 0.12 + audioBass * 0.05;
        orbGroup.scale.setScalar(scale * beatScalePulse);
        orbGroup.position.set(heroXOffset, heroYOffset, domeGrow * 0.25 + domePush * 2.05);

        const swayY = Math.sin(elapsed * 0.55) * 0.14 + (pointerCurrent.x - 0.5) * 0.24;
        const swayX = Math.cos(elapsed * 0.42) * 0.08 + (pointerCurrent.y - 0.5) * 0.18 - audioBeat * 0.04;
        const domeRotY = elapsed * 0.16 + (pointerCurrent.x - 0.5) * 0.45 + st.progress * 7.5;
        const domeRotX = (pointerCurrent.y - 0.5) * 0.35 + Math.sin(elapsed * 0.25) * 0.12;
        const rotMix = smoothstep(0.08, 0.65, domeGrow);
        orbGroup.rotation.y = swayY + (domeRotY - swayY) * rotMix;
        orbGroup.rotation.x = swayX + (domeRotX - swayX) * rotMix;
        // Apply periodic beat diagonal spin only to the orb shell so the dotted W stays front-facing & crisp
        orbShellPivot.rotation.y = beatRotY * heroBlend * (1 - rotMix);
        orbShellPivot.rotation.x = beatRotX * heroBlend * (1 - rotMix);

        orbSharedUniforms.u_smoothSphere.value = smoothstep(0.08, 0.72, domeGrow);
        orbSharedUniforms.u_wireMix.value = smoothstep(0.15, 0.9, domePush) * 0.88;
        orbSharedUniforms.u_break.value = smoothstep(0.0, 0.82, portalVal);
        orbSharedUniforms.u_alpha.value = 1 - smoothstep(0.45, 0.9, portalVal);

        const showHeroAccents = heroAccentAlpha > 0.01;
        wEmblemMesh.visible = showHeroAccents;
        wEmblemMesh.scale.setScalar(1 + activeBeat * 0.065);
        wEmblemMat.uniforms.u_alpha.value = heroAccentAlpha;

        heroAccentsGroup.visible = showHeroAccents;
        if (showHeroAccents) {
          heroAccentsGroup.position.copy(orbGroup.position);
          heroAccentsGroup.scale.setScalar(scale * (1 + activeBeat * 0.045) * (1 - domeGrow * 0.25));
          ringMat1.uniforms.u_alpha.value = heroAccentAlpha;
          ringMat2.uniforms.u_alpha.value = heroAccentAlpha;

          const pTiltX = (pointerCurrent.x - 0.5) * 0.14;
          const pTiltY = (pointerCurrent.y - 0.5) * 0.12;
          orbitRig1.rotation.set(
            0.96 + Math.sin(elapsed * 0.32) * 0.05 + pTiltY,
            -0.30 + Math.cos(elapsed * 0.28) * 0.06 + pTiltX,
            0.28
          );
          orbitRig2.rotation.set(
            1.14 - Math.cos(elapsed * 0.30) * 0.05 - pTiltY,
            0.34 + Math.sin(elapsed * 0.26) * 0.06 + pTiltX,
            -0.26
          );

          // Rings & cards rotate together at a very slow, smooth orbital speed
          const ring1Spin = elapsed * 0.048;
          const ring2Spin = elapsed * 0.038;
          ringMesh1.rotation.z = ring1Spin;
          ringMesh2.rotation.z = ring2Spin;

          const a0 = Math.PI * 0.40 + ring1Spin; // AI Automation (Ring 1)
          const a1 = Math.PI * 1.04 + ring2Spin; // Creative & Content (Ring 2)
          const a2 = Math.PI * 0.04 + ring2Spin; // Digital Growth (Ring 2)
          const a3 = -Math.PI * 0.42 + ring1Spin; // Pop-Culturization (Ring 1)
          orbitAnchor0.position.set(Math.cos(a0) * 1.56, Math.sin(a0) * 1.66, 0.24);
          orbitAnchor1.position.set(Math.cos(a1) * 1.56, Math.sin(a1) * 1.52, 0.18);
          orbitAnchor2.position.set(Math.cos(a2) * 1.60, Math.sin(a2) * 1.52, 0.22);
          orbitAnchor3.position.set(Math.cos(a3) * 1.56, Math.sin(a3) * 1.66, 0.24);
        }
      } else if (footerTerrainVisible) {
        orbGroup.visible = true;
        orbShellPivot.rotation.set(0, 0, 0);
        wEmblemMesh.visible = false;
        heroAccentsGroup.visible = false;
        orbGroup.scale.setScalar(2.6 * restResponsiveScale);
        orbGroup.position.set(0, -4.35 + footerEnter * 0.92, 0.5);
        orbGroup.rotation.y = elapsed * 0.09;
        orbGroup.rotation.x = 0.22;
        orbSharedUniforms.u_tunnel.value = 1.0;
        orbSharedUniforms.u_smoothSphere.value = 0.25;
        orbSharedUniforms.u_wireMix.value = 1.0;
        orbSharedUniforms.u_break.value = 0.0;
        orbSharedUniforms.u_alpha.value = footerEnter * 0.88;
      } else {
        orbGroup.visible = false;
        wEmblemMesh.visible = false;
        heroAccentsGroup.visible = false;
      }

      // Sync projected 3D orbital cards across desktop & small screens with subtle tilt & depth translucency
      const cardEls = orbitCardsRef?.current;
      if (cardEls && cardEls.length) {
        const showCards = heroOrbVisible && heroAccentAlpha > 0.02;
        if (showCards) {
          heroAccentsGroup.updateMatrixWorld(true);
        }
        const isSmall = vw < 900;
        const smallCardScale = isSmall ? Math.max(0.82, Math.min(0.95, vw / 420)) : 1;
        const padX = isSmall ? 54 : 80;
        const cardTilts = [
          { rx: 8, ry: -10, rz: 2.6 },
          { rx: 6, ry: 11, rz: -2.8 },
          { rx: 6, ry: -11, rz: 2.8 },
          { rx: -8, ry: -8, rz: -2.2 },
        ];
        for (let i = 0; i < cardEls.length; i++) {
          const el = cardEls[i];
          const anchor = orbitAnchors[i];
          if (!el || !anchor) continue;
          if (!showCards) {
            if (el.style.visibility !== 'hidden') {
              el.style.opacity = '0';
              el.style.visibility = 'hidden';
            }
            continue;
          }
          anchor.getWorldPosition(tmpAnchorProj);
          const worldZ = tmpAnchorProj.z;
          tmpAnchorProj.project(camera);
          const rawX = (tmpAnchorProj.x * 0.5 + 0.5) * vw;
          const sx = isSmall ? Math.max(padX, Math.min(vw - padX, rawX)) : rawX;
          const sy = (-tmpAnchorProj.y * 0.5 + 0.5) * vh;
          const depthScale = Math.max(0.86, Math.min(1.06, 0.96 + worldZ * 0.065)) * smallCardScale;
          const depthAlpha = 0.64 + 0.36 * smoothstep(-0.7, 0.55, worldZ);
          const tilt = cardTilts[i] || { rx: 0, ry: 0, rz: 0 };
          el.style.visibility = 'visible';
          el.style.opacity = (heroAccentAlpha * depthAlpha).toFixed(3);
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) perspective(850px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) rotateZ(${tilt.rz}deg) scale(${depthScale.toFixed(3)})`;
        }
      }

      const emblemFade = smoothstep(0.28, 0.92, footerEnter);
      const emblemProj = emblemGroup.position.clone().project(camera);
      const ex = emblemProj.x * 0.5 + 0.5;
      const ey = emblemProj.y * 0.5 + 0.5;
      const dScreen = Math.hypot((pointerCurrent.x - ex) * (camera.aspect || 1), pointerCurrent.y - ey);
      const isNearEmblem = hasPointerMoved && (emblemHovered || dScreen < 0.17) && emblemFade > 0.35;

      emblemHoverMix += ((isNearEmblem ? 1 : 0) - emblemHoverMix) * Math.min(1, dt * 8);
      emblemSolidMat.uniforms.u_hoverSpot.value = emblemHoverMix;
      emblemWireMat.uniforms.u_hoverSpot.value = emblemHoverMix;
      emblemSolidMat.uniforms.u_alpha.value = emblemFade;
      emblemWireMat.uniforms.u_alpha.value = emblemFade;

      if (emblemFade > 0.01) {
        emblemGroup.visible = true;
        emblemGroup.position.set(0, 1.04 - (1 - emblemFade) * 0.28, 0.8);
        emblemGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.4 + (pointerCurrent.x - 0.5) * 0.55;
        emblemGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.1 + (pointerCurrent.y - 0.5) * 0.25;
        emblemGroup.scale.setScalar((0.8 + emblemFade * 0.2) * restResponsiveScale);
      } else {
        emblemGroup.visible = false;
      }

      bgUniforms.u_bleed.value = footerEnter * 0.65;

      renderer.clear();
      renderer.render(bgScene, bgCam);
      renderer.clearDepth();
      renderer.render(scene, camera);

      if (portalActive) {
        portalRenderer.clear();
        portalRenderer.render(portalScene, portalCam);
      }
    });

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('mousemove', handlePointerMove);
      document.documentElement.removeEventListener('pointerenter', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
      window.removeEventListener('touchstart', markTouch);
      window.removeEventListener('touchend', markTouch);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('scroll', handleWindowScroll);
      window.removeEventListener('resize', handleResize);
      fineHoverMq.removeEventListener?.('change', handleHoverChange);
      dracoLoader.dispose();
      pmrem.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      portalGeo.dispose();
      portalMat.dispose();
      orbGeo.dispose();
      orbSolidMat.dispose();
      orbWireMat.dispose();
      wEmblemGeo.dispose();
      wEmblemMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      fallbackEnv.dispose();
      loadedEnvRaw?.dispose();
      loadedEnvRT?.dispose();
      emblemMatList.forEach((m) => m.dispose());
      portalRenderer.dispose();
      renderer.dispose();
    };
  }, [scrollStateRef, audioLevelRef, orbitCardsRef, onReadyProgress]);

  return (
    <>
      <canvas ref={canvasRef} className="webgl" aria-hidden="true" />
      <canvas ref={portalCanvasRef} className="webgl-portal" aria-hidden="true" />
    </>
  );
}
