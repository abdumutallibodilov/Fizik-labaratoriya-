import { ChevronDown, ChevronUp, Plus, RotateCcw, Play, Pause } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface OrbitBody {
  group: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  mass: number;
  trailPts: Float32Array;
  trailGeo: THREE.BufferGeometry;
  trailLine: THREE.Line;
  trailCount: number;
}

const _diff = new THREE.Vector3();
const _acc = new THREE.Vector3();
const MAX_TRAIL = 140;

export function Orbital3DScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [gravityConst, setGravityConst] = useState(18);
  const [running, setRunning] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [bodyCount, setBodyCount] = useState(4);

  const stateRef = useRef({
    gravityConst: 18,
    running: true,
    addPlanetTrigger: null as (() => void) | null,
    resetTrigger: null as (() => void) | null,
  });

  useEffect(() => {
    stateRef.current.gravityConst = gravityConst;
  }, [gravityConst]);

  useEffect(() => {
    stateRef.current.running = running;
  }, [running]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080d1b);
    scene.fog = new THREE.FogExp2(0x080d1b, 0.012);

    const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 220);
    camera.position.set(0, 14, 24);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 65;

    // 3-Point Lighting + Warm/Cool Contrast
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0f172a, 0.65);
    scene.add(hemiLight);

    const centralLight = new THREE.PointLight(0xfbbf24, 48, 80, 1.5);
    centralLight.position.set(0, 0, 0);
    scene.add(centralLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
    rimLight.position.set(-15, 18, -12);
    scene.add(rimLight);

    // Instanced starfield
    const starCount = 360;
    const starGeo = new THREE.OctahedronGeometry(0.11, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const r = 38 + Math.random() * 60;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      );
      const s = 0.5 + Math.random() * 1.3;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
    stars.computeBoundingSphere();
    scene.add(stars);

    // Composite 3D Central Star & Gravitational Core (4 distinct parts)
    const starGroup = new THREE.Group();
    const coreGeo = new THREE.SphereGeometry(1.7, 32, 32);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.35,
      metalness: 0.1,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    starGroup.add(coreMesh);

    const ringGeo1 = new THREE.TorusGeometry(2.6, 0.06, 12, 64);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.85,
      roughness: 0.2,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 2.2;
    starGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(3.1, 0.04, 12, 64);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      metalness: 0.8,
      roughness: 0.28,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.y = Math.PI / 3;
    starGroup.add(ring2);

    // Reference orbital plane grid
    const gridHelper = new THREE.GridHelper(36, 18, 0x38bdf8, 0x1e293b);
    gridHelper.position.y = -0.04;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.25;
    scene.add(gridHelper);
    scene.add(starGroup);

    const orbitBodies: OrbitBody[] = [];
    const PALETTE = [0x38bdf8, 0x34d399, 0xa78bfa, 0xf472b6, 0xfb923c];

    const createOrbitingPlanet = (radiusDist: number, inclination: number, colorHex: number, size: number) => {
      const group = new THREE.Group();

      // Composite 3-part planet (core + metallic equatorial collar + mini moon)
      const pGeo = new THREE.SphereGeometry(size, 24, 24);
      const pMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.32,
        metalness: 0.35,
      });
      const planetMesh = new THREE.Mesh(pGeo, pMat);
      group.add(planetMesh);

      const collarGeo = new THREE.TorusGeometry(size * 1.45, size * 0.1, 10, 40);
      const collarMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.85,
        roughness: 0.22,
      });
      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.rotation.x = Math.PI / 2.3;
      group.add(collar);

      const moonGeo = new THREE.SphereGeometry(size * 0.28, 12, 12);
      const moonMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75, metalness: 0.1 });
      const moon = new THREE.Mesh(moonGeo, moonMat);
      moon.position.set(size * 1.9, 0.2, 0);
      group.add(moon);

      const angle = Math.random() * Math.PI * 2;
      const pos = new THREE.Vector3(
        Math.cos(angle) * radiusDist,
        Math.sin(angle) * Math.sin(inclination) * radiusDist * 0.35,
        Math.sin(angle) * radiusDist
      );

      // Circular orbit speed v = sqrt(G * M_star / r)
      const gStar = stateRef.current.gravityConst * 2.5;
      const speed = Math.sqrt(gStar / radiusDist);
      const tangent = new THREE.Vector3(-Math.sin(angle), Math.cos(angle) * Math.sin(inclination) * 0.25, Math.cos(angle)).normalize();
      const vel = tangent.multiplyScalar(speed);

      group.position.copy(pos);
      scene.add(group);

      const trailPts = new Float32Array(MAX_TRAIL * 3);
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPts, 3));
      const trailMat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.55 });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      trailLine.frustumCulled = false;
      scene.add(trailLine);

      orbitBodies.push({
        group,
        pos,
        vel,
        mass: size * 2,
        trailPts,
        trailGeo,
        trailLine,
        trailCount: 0,
      });
      setBodyCount(orbitBodies.length);
    };

    const resetSystem = () => {
      for (const b of orbitBodies) {
        scene.remove(b.group);
        scene.remove(b.trailLine);
        b.trailGeo.dispose();
      }
      orbitBodies.length = 0;
      createOrbitingPlanet(5.5, 0.15, PALETTE[0], 0.48);
      createOrbitingPlanet(8.2, -0.22, PALETTE[1], 0.56);
      createOrbitingPlanet(11.4, 0.35, PALETTE[2], 0.65);
      createOrbitingPlanet(14.5, -0.1, PALETTE[3], 0.44);
    };

    resetSystem();

    stateRef.current.addPlanetTrigger = () => {
      if (orbitBodies.length >= 14) return;
      const dist = 5 + Math.random() * 11;
      const col = PALETTE[orbitBodies.length % PALETTE.length];
      createOrbitingPlanet(dist, (Math.random() - 0.5) * 0.7, col, 0.35 + Math.random() * 0.35);
    };
    stateRef.current.resetTrigger = resetSystem;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const dt = Math.min(0.04, clock.getDelta());

      ring1.rotation.z += dt * 0.7;
      ring2.rotation.x += dt * 0.5;

      if (stateRef.current.running) {
        const gStar = stateRef.current.gravityConst * 2.5;
        const sub = 3;
        const hDt = dt / sub;

        for (let s = 0; s < sub; s++) {
          for (const b of orbitBodies) {
            _diff.copy(b.pos).negate();
            const rSq = Math.max(4.5, _diff.lengthSq());
            const r = Math.sqrt(rSq);
            _acc.copy(_diff).divideScalar(r).multiplyScalar(gStar / rSq);
            b.vel.addScaledVector(_acc, hDt);
            b.pos.addScaledVector(b.vel, hDt);
          }
        }

        for (const b of orbitBodies) {
          b.group.position.copy(b.pos);
          b.group.rotation.y += dt * 1.4;

          // Update trail buffer
          if (b.trailCount < MAX_TRAIL) {
            const idx = b.trailCount * 3;
            b.trailPts[idx] = b.pos.x;
            b.trailPts[idx + 1] = b.pos.y;
            b.trailPts[idx + 2] = b.pos.z;
            b.trailCount++;
          } else {
            b.trailPts.copyWithin(0, 3);
            const idx = (MAX_TRAIL - 1) * 3;
            b.trailPts[idx] = b.pos.x;
            b.trailPts[idx + 1] = b.pos.y;
            b.trailPts[idx + 2] = b.pos.z;
          }
          b.trailGeo.setDrawRange(0, b.trailCount);
          (b.trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw < 10 || nh < 10) return;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[420px] bg-[#080D1B] overflow-hidden">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal Top-Left Info Header (solid rgba, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 px-3.5 py-2 rounded-xl bg-[#10182B]/90 border border-slate-700/80 text-xs text-slate-200">
        <div className="font-bold text-white">3D Gravitatsiya maydoni (Three.js)</div>
        <div className="text-[11px] text-slate-400">
          Kamerani aylantirish uchun bosing va torting · Sayyoralar: {bodyCount} ta
        </div>
      </div>

      {/* Collapsible Bottom Control Dock (per Three.js skill spec) */}
      <div
        className="absolute left-1/2 -translate-x-1/2 bottom-4 w-[min(680px,94vw)] transition-transform duration-200"
        style={{ transform: dockCollapsed ? 'translate(-50%, calc(100% + 4px))' : 'translate(-50%, 0)' }}
      >
        <div className="flex justify-center mb-1.5">
          <button
            onClick={() => setDockCollapsed((c) => !c)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#151F35] border border-slate-700 text-[11px] font-medium text-slate-200 hover:text-white"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {dockCollapsed ? 'Boshqaruvni ko‘rsatish' : 'Boshqaruvni yashirish'}
          </button>
        </div>

        <div className="rounded-2xl bg-[#10182B]/95 border border-slate-700/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#38BDF8] text-[#080D1B] font-bold"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              {running ? 'Pauza' : 'Davom'}
            </button>
            <button
              onClick={() => stateRef.current.addPlanetTrigger?.()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#34D399]/20 text-[#34D399] border border-[#34D399]/40 font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Sayyora qo‘shish
            </button>
            <button
              onClick={() => stateRef.current.resetTrigger?.()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Qayta
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <span className="text-slate-400 whitespace-nowrap">Tortishish kuchi:</span>
            <input
              type="range"
              min={4}
              max={40}
              step={1}
              value={gravityConst}
              onChange={(e) => setGravityConst(Number(e.target.value))}
              className="w-full"
            />
            <span className="font-mono text-[#38BDF8] w-10 text-right">{gravityConst}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
