import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Play,
  Pause,
  StepForward,
  RotateCcw,
  Plus,
  Minus,
  Box,
  Move3d,
} from 'lucide-react';

// Shared Three.js Scene Canvas Wrapper with OrbitControls + ResizeObserver + clean disposal
function ThreeCanvas({ height = 360, cameraPos = [12, 10, 14], target = [0, 1.5, 0], onBuildScene, deps = [] }) {
  const mountRef = useRef(null);
  const sceneStateRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const h = height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1120');
    scene.fog = new THREE.FogExp2('#0b1120', 0.016);

    const camera = new THREE.PerspectiveCamera(45, width / h, 0.1, 150);
    camera.position.set(...cameraPos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(...target);
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minDistance = 5;
    controls.maxDistance = 42;
    controls.update();

    // Lighting
    const hemi = new THREE.HemisphereLight('#c7d2fe', '#1e293b', 0.9);
    scene.add(hemi);

    const dir = new THREE.DirectionalLight('#ffffff', 1.35);
    dir.position.set(14, 22, 12);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 1024;
    dir.shadow.mapSize.height = 1024;
    scene.add(dir);

    const rim = new THREE.PointLight('#38bdf8', 0.9, 40);
    rim.position.set(-12, 8, -10);
    scene.add(rim);

    // Subtle dark floor & grid
    const grid = new THREE.GridHelper(32, 32, '#334155', '#1e293b');
    grid.position.y = 0;
    scene.add(grid);

    const floorGeo = new THREE.PlaneGeometry(40, 40);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9, metalness: 0.1 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    scene.add(floor);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    let animCallback = null;
    sceneStateRef.current = {
      scene,
      dynamicGroup,
      camera,
      controls,
      setAnimCallback: (fn) => {
        animCallback = fn;
      },
    };

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      controls.update();
      if (animCallback) animCallback(t);
      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(260, entry.contentRect.width);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      sceneStateRef.current = null;
    };
  }, [height]);

  // Rebuild dynamic 3D objects cleanly whenever state deps change
  useEffect(() => {
    const st = sceneStateRef.current;
    if (!st || !onBuildScene) return;
    while (st.dynamicGroup.children.length > 0) {
      const child = st.dynamicGroup.children[0];
      st.dynamicGroup.remove(child);
    }
    const cb = onBuildScene(st.dynamicGroup, THREE);
    st.setAnimCallback(typeof cb === 'function' ? cb : null);
  }, deps);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 shadow-inner">
      <div ref={mountRef} style={{ height }} className="w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute bottom-2.5 right-3 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-700 text-[11px] text-slate-300 flex items-center gap-1.5 backdrop-blur">
        <Move3d className="w-3.5 h-3.5 text-cyan-400" /> Kéo chuột để xoay 360° • Cuộn để phóng to/thu nhỏ
      </div>
    </div>
  );
}

// ============================================================================
// 1. MÔ PHỎNG 3D TRẠM CẢM BIẾN (TRAMCB — Đề HSG TP.HCM 25-26)
// ============================================================================
export function TramCB3DSim({ compact = false }) {
  const points = [1, 2, 3, 7, 10, 14, 15, 20];
  const [radius, setRadius] = useState(2);
  const [maxK, setMaxK] = useState(3);
  const [bsSteps, setBsSteps] = useState(null);
  const [bsIdx, setBsIdx] = useState(0);

  // Greedy placement for current radius
  const stations = [];
  let cover = -1;
  for (const p of points) {
    if (p > cover) {
      stations.push({ center: p + radius, left: p, right: p + 2 * radius });
      cover = p + 2 * radius;
    }
  }
  const ok = stations.length <= maxK;

  const runBinarySearchDemo = () => {
    let L = 0;
    let R = 10;
    const steps = [];
    while (L <= R) {
      const mid = Math.floor((L + R) / 2);
      let used = 0;
      let cov = -1;
      for (const p of points) {
        if (p > cov) {
          used++;
          cov = p + 2 * mid;
        }
      }
      steps.push({ L, R, mid, used, ok: used <= maxK });
      if (used <= maxK) R = mid - 1;
      else L = mid + 1;
    }
    setBsSteps(steps);
    setBsIdx(0);
    if (steps.length > 0) setRadius(steps[0].mid);
  };

  const nextBsStep = () => {
    if (!bsSteps) return;
    const next = Math.min(bsSteps.length - 1, bsIdx + 1);
    setBsIdx(next);
    setRadius(bsSteps[next].mid);
  };

  return (
    <div className="rounded-2xl border border-cyan-300/60 bg-slate-900 text-white p-4 sm:p-5 space-y-3.5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-300">
            Mô phỏng 3D WebGL — Đặc sản Đề HSG TP.HCM
          </span>
          <h3 className="text-base sm:text-lg font-extrabold">
            Trạm Cảm Biến 3D (TRAMCB) — Nhị phân trên Bán kính R + Tham lam
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={runBinarySearchDemo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition"
          >
            <Play className="w-3.5 h-3.5" /> Chạy Nhị phân tìm R nhỏ nhất
          </button>
          {bsSteps && (
            <button
              onClick={nextBsStep}
              disabled={bsIdx >= bsSteps.length - 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs disabled:opacity-40"
            >
              <StepForward className="w-3.5 h-3.5" /> Bước BS ({bsIdx + 1}/{bsSteps.length})
            </button>
          )}
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-800/80 rounded-xl p-3 border border-slate-700">
        <div>
          <div className="flex justify-between text-xs font-bold mb-1">
            <span className="text-slate-300">Bán kính phủ sóng R:</span>
            <span className="font-mono text-amber-300">R = {radius} (phủ dài {2 * radius})</span>
          </div>
          <input
            type="range"
            min={0}
            max={10}
            value={radius}
            onChange={(e) => {
              setBsSteps(null);
              setRadius(Number(e.target.value));
            }}
            className="w-full accent-cyan-400"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs font-bold mb-1">
            <span className="text-slate-300">Số trạm tối đa K:</span>
            <span className="font-mono text-cyan-300">K = {maxK} trạm</span>
          </div>
          <input
            type="range"
            min={1}
            max={6}
            value={maxK}
            onChange={(e) => {
              setBsSteps(null);
              setMaxK(Number(e.target.value));
            }}
            className="w-full accent-emerald-400"
          />
        </div>
        <div
          className={`rounded-lg px-3 py-2 flex flex-col justify-center border text-xs font-bold ${
            ok
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
              : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
          }`}
        >
          <span>Cần dùng: {stations.length} / {maxK} trạm</span>
          <span className="text-[11px] opacity-90">
            {ok ? '✓ HỢP LỆ -> Thử giảm R xuống!' : '✗ THIẾU TRẠM -> Phải tăng R lên!'}
          </span>
        </div>
      </div>

      {bsSteps && (
        <div className="rounded-xl bg-indigo-950/90 border border-indigo-500/40 px-3.5 py-2 text-xs text-indigo-100">
          <strong>Nhị phân bước {bsIdx + 1}:</strong> Khoảng <code>[L={bsSteps[bsIdx].L}, R={bsSteps[bsIdx].R}]</code> → thử{' '}
          <code className="text-amber-300 font-bold">mid = {bsSteps[bsIdx].mid}</code> → cần{' '}
          <strong>{bsSteps[bsIdx].used}</strong> trạm ({bsSteps[bsIdx].ok ? '≤ K: Đạt! Hạ R = mid - 1' : '> K: Không đủ! Tăng L = mid + 1'}).
        </div>
      )}

      <ThreeCanvas
        height={compact ? 300 : 380}
        cameraPos={[0, 10, 19]}
        target={[0, 1, 0]}
        deps={[radius, maxK]}
        onBuildScene={(group) => {
          const offset = 10.5;
          // 3D Road strip
          const road = new THREE.Mesh(
            new THREE.BoxGeometry(24, 0.25, 2.8),
            new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 })
          );
          road.position.set(0, 0.12, 0);
          group.add(road);

          // Sensor target points along the road
          points.forEach((p) => {
            const x = p - offset;
            const pillar = new THREE.Mesh(
              new THREE.CylinderGeometry(0.18, 0.24, 0.9, 16),
              new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.35 })
            );
            pillar.position.set(x, 0.7, 0);
            group.add(pillar);

            const cap = new THREE.Mesh(
              new THREE.SphereGeometry(0.26, 16, 16),
              new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#eab308', emissiveIntensity: 0.7 })
            );
            cap.position.set(x, 1.25, 0);
            group.add(cap);
          });

          // Greedily placed stations + translucent 3D hemisphere coverage domes
          const domes = [];
          const domeColor = ok ? '#10b981' : '#f43f5e';
          stations.forEach((st) => {
            const cx = Math.min(20, st.center) - offset;
            // Antenna tower
            const tower = new THREE.Mesh(
              new THREE.CylinderGeometry(0.1, 0.22, 2.8, 12),
              new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.5, roughness: 0.2 })
            );
            tower.position.set(cx, 1.5, 0);
            group.add(tower);

            const beacon = new THREE.Mesh(
              new THREE.SphereGeometry(0.28, 16, 16),
              new THREE.MeshStandardMaterial({ color: domeColor, emissive: domeColor, emissiveIntensity: 1 })
            );
            beacon.position.set(cx, 3.0, 0);
            group.add(beacon);

            // Coverage Dome
            const rVis = Math.max(0.45, radius);
            const domeGeo = new THREE.SphereGeometry(rVis, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2);
            const domeMat = new THREE.MeshStandardMaterial({
              color: domeColor,
              transparent: true,
              opacity: 0.26,
              side: THREE.DoubleSide,
              roughness: 0.2,
            });
            const dome = new THREE.Mesh(domeGeo, domeMat);
            dome.position.set(cx, 0.25, 0);
            group.add(dome);
            domes.push(dome);

            // Ground coverage ring
            const ring = new THREE.Mesh(
              new THREE.RingGeometry(Math.max(0.3, rVis - 0.1), rVis, 48),
              new THREE.MeshBasicMaterial({ color: domeColor, side: THREE.DoubleSide })
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(cx, 0.28, 0);
            group.add(ring);
          });

          return (t) => {
            domes.forEach((d, idx) => {
              d.material.opacity = 0.22 + 0.08 * Math.sin(t * 2.5 + idx);
            });
          };
        }}
      />

      <p className="text-xs text-slate-300 leading-relaxed">
        💡 <strong>Tư duy cốt lõi trong 3D:</strong> Các trụ <span className="text-amber-300 font-bold">màu vàng</span> là điểm cần giám sát (đã sắp xếp từ trái sang phải). Khi gặp điểm đầu tiên chưa nằm trong mái vòm sóng, Tham lam đặt 1 trạm sao cho <strong>mép trái vòm vừa chạm điểm đó</strong> → tâm trạm ở <code>x[i] + R</code> và phủ tới <code>x[i] + 2×R</code>!
      </p>
    </div>
  );
}

// ============================================================================
// 2. MÔ PHỎNG 3D CẮT GỖ (CATGO — Nhị phân trên đáp án)
// ============================================================================
export function CatGo3DSim({ compact = false }) {
  const trees = [6, 11, 4, 14, 9, 12, 7, 15, 5, 10];
  const targetM = 28;
  const [cutH, setCutH] = useState(8);

  const harvested = trees.reduce((s, h) => s + Math.max(0, h - cutH), 0);
  const enough = harvested >= targetM;

  return (
    <div className="rounded-2xl border border-amber-300/60 bg-slate-900 text-white p-4 sm:p-5 space-y-3.5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
            Mô phỏng 3D WebGL — Nhị phân trên Đáp án
          </span>
          <h3 className="text-base sm:text-lg font-extrabold">
            Cắt Gỗ 3D (CATGO) — Lưỡi cưa Laser & Tính Đơn Điệu
          </h3>
        </div>
        <div
          className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold ${
            enough
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
              : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
          }`}
        >
          Thu được: {harvested} / {targetM} m gỗ ({enough ? 'ĐỦ → Nâng H lên!' : 'THIẾU → Hạ H xuống!'})
        </div>
      </div>

      <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="flex justify-between text-xs font-bold mb-1">
            <span>Độ cao lưỡi cưa H = mid:</span>
            <span className="font-mono text-amber-300">H = {cutH} mét (Đáp án tối ưu = 7m)</span>
          </div>
          <input
            type="range"
            min={0}
            max={15}
            value={cutH}
            onChange={(e) => setCutH(Number(e.target.value))}
            className="w-full accent-amber-400"
          />
        </div>
        <div className="flex gap-1.5">
          {[4, 7, 10].map((v) => (
            <button
              key={v}
              onClick={() => setCutH(v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold font-mono ${
                cutH === v ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
              }`}
            >
              H={v}
            </button>
          ))}
        </div>
      </div>

      <ThreeCanvas
        height={compact ? 300 : 370}
        cameraPos={[11, 10, 15]}
        target={[0, 3.5, 0]}
        deps={[cutH]}
        onBuildScene={(group) => {
          const scaleY = 0.55;
          const sawY = cutH * scaleY;

          // Translucent glowing 3D laser saw plane
          const saw = new THREE.Mesh(
            new THREE.BoxGeometry(19, 0.08, 4.5),
            new THREE.MeshStandardMaterial({
              color: enough ? '#10b981' : '#f43f5e',
              emissive: enough ? '#059669' : '#e11d48',
              emissiveIntensity: 0.7,
              transparent: true,
              opacity: 0.4,
            })
          );
          saw.position.set(0, sawY, 0);
          group.add(saw);

          const floatingTops = [];
          trees.forEach((h, i) => {
            const x = (i - (trees.length - 1) / 2) * 1.75;
            const trunkH = Math.min(h, cutH) * scaleY;
            const cutPartH = Math.max(0, h - cutH) * scaleY;

            if (trunkH > 0.01) {
              const trunk = new THREE.Mesh(
                new THREE.CylinderGeometry(0.42, 0.52, trunkH, 14),
                new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 })
              );
              trunk.position.set(x, trunkH / 2, 0);
              group.add(trunk);
            }

            if (cutPartH > 0.01) {
              const topBlock = new THREE.Mesh(
                new THREE.CylinderGeometry(0.38, 0.42, cutPartH, 14),
                new THREE.MeshStandardMaterial({
                  color: '#fbbf24',
                  emissive: '#d97706',
                  emissiveIntensity: 0.45,
                  roughness: 0.3,
                })
              );
              topBlock.position.set(x, trunkH + cutPartH / 2 + 0.22, 0);
              topBlock.userData.baseY = trunkH + cutPartH / 2 + 0.22;
              group.add(topBlock);
              floatingTops.push(topBlock);
            }
          });

          return (t) => {
            floatingTops.forEach((b, idx) => {
              b.position.y = b.userData.baseY + Math.sin(t * 3 + idx * 0.6) * 0.08;
            });
          };
        }}
      />

      <p className="text-xs text-slate-300 leading-relaxed">
        💡 <strong>Hiểu ngay trong 5 giây:</strong> Kéo thanh <code>H</code> xuống → phần gỗ vàng nổi phía trên lưỡi cưa tăng lên! Kéo <code>H</code> lên cao quá → gỗ thu được ít hơn <code>M = {targetM}</code>. Tính đơn điệu này giúp Binary Search chỉ cần <strong>30 bước</strong> để tìm H tối ưu ngay cả khi cây cao 10⁹!
      </p>
    </div>
  );
}

// ============================================================================
// 3. MÔ PHỎNG 3D STACK (LIFO) & QUEUE (FIFO)
// ============================================================================
export function StackQueue3DSim({ compact = false }) {
  const [stackItems, setStackItems] = useState([10, 25, 40]);
  const [queueItems, setQueueItems] = useState([10, 25, 40]);
  const [nextVal, setNextVal] = useState(55);
  const [log, setLog] = useState('Thử bấm Push / Pop để quan sát sự khác biệt 3D giữa Ngăn xếp (LIFO) và Hàng đợi (FIFO)!');

  const pushBoth = () => {
    if (stackItems.length >= 7) {
      setLog('Đã đầy 7 khối mẫu — hãy bấm Pop để lấy bớt phần tử ra!');
      return;
    }
    setStackItems((s) => [...s, nextVal]);
    setQueueItems((q) => [...q, nextVal]);
    setLog(`PUSH(${nextVal}): Stack chồng lên ĐỈNH (trên cùng), còn Queue xếp vào CUỐI hàng!`);
    setNextVal((v) => v + 15);
  };

  const popBoth = () => {
    if (stackItems.length === 0) {
      setLog('Stack và Queue đang rỗng — nhớ luôn kiểm tra !empty() trước khi pop để tránh RTE!');
      return;
    }
    const poppedS = stackItems[stackItems.length - 1];
    const poppedQ = queueItems[0];
    setStackItems((s) => s.slice(0, -1));
    setQueueItems((q) => q.slice(1));
    setLog(`POP(): Stack lấy phần tử VÀO SAU CÙNG (${poppedS} ở đỉnh) — Queue lấy phần tử VÀO ĐẦU TIÊN (${poppedQ} ở đầu hàng)!`);
  };

  const reset = () => {
    setStackItems([10, 25, 40]);
    setQueueItems([10, 25, 40]);
    setNextVal(55);
    setLog('Đã đặt lại dữ liệu ban đầu.');
  };

  return (
    <div className="rounded-2xl border border-indigo-300/60 bg-slate-900 text-white p-4 sm:p-5 space-y-3.5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-300">
            Mô phỏng 3D Cấu trúc dữ liệu STL
          </span>
          <h3 className="text-base sm:text-lg font-extrabold">
            So sánh 3D: Ngăn xếp Stack (LIFO) vs. Hàng đợi Queue (FIFO)
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={pushBoth}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Push ({nextVal})
          </button>
          <button
            onClick={popBoth}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs"
          >
            <Minus className="w-3.5 h-3.5" /> Pop
          </button>
          <button
            onClick={reset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Đặt lại
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-slate-800/90 border border-slate-700 px-3.5 py-2 text-xs text-indigo-100">
        {log}
      </div>

      <ThreeCanvas
        height={compact ? 300 : 360}
        cameraPos={[0, 9, 17]}
        target={[0, 2.5, 0]}
        deps={[stackItems.join(','), queueItems.join(',')]}
        onBuildScene={(group) => {
          const palette = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6'];

          // LEFT: 3D Glass Tube for Stack (LIFO) at x = -5
          const tube = new THREE.Mesh(
            new THREE.CylinderGeometry(1.45, 1.45, 7.6, 24, 1, true),
            new THREE.MeshStandardMaterial({
              color: '#818cf8',
              transparent: true,
              opacity: 0.16,
              side: THREE.DoubleSide,
            })
          );
          tube.position.set(-5.2, 3.8, 0);
          group.add(tube);

          const baseS = new THREE.Mesh(
            new THREE.CylinderGeometry(1.6, 1.7, 0.3, 24),
            new THREE.MeshStandardMaterial({ color: '#4f46e5' })
          );
          baseS.position.set(-5.2, 0.15, 0);
          group.add(baseS);

          let topBlock = null;
          stackItems.forEach((v, idx) => {
            const isTop = idx === stackItems.length - 1;
            const cube = new THREE.Mesh(
              new THREE.BoxGeometry(1.9, 0.85, 1.9),
              new THREE.MeshStandardMaterial({
                color: palette[idx % palette.length],
                emissive: isTop ? '#fbbf24' : '#000000',
                emissiveIntensity: isTop ? 0.35 : 0,
                roughness: 0.25,
              })
            );
            cube.position.set(-5.2, 0.8 + idx * 1.0, 0);
            group.add(cube);
            if (isTop) topBlock = cube;
          });

          // RIGHT: 3D Conveyor Track for Queue (FIFO) at x = 3.5
          const track = new THREE.Mesh(
            new THREE.BoxGeometry(10.5, 0.3, 2.4),
            new THREE.MeshStandardMaterial({ color: '#0f766e' })
          );
          track.position.set(3.5, 0.15, 0);
          group.add(track);

          let frontBlock = null;
          queueItems.forEach((v, idx) => {
            const isFront = idx === 0;
            const cube = new THREE.Mesh(
              new THREE.BoxGeometry(1.25, 1.25, 1.25),
              new THREE.MeshStandardMaterial({
                color: palette[(idx + 2) % palette.length],
                emissive: isFront ? '#34d399' : '#000000',
                emissiveIntensity: isFront ? 0.45 : 0,
                roughness: 0.25,
              })
            );
            cube.position.set(-0.6 + idx * 1.45, 0.95, 0);
            group.add(cube);
            if (isFront) frontBlock = cube;
          });

          return (t) => {
            if (topBlock) topBlock.rotation.y = Math.sin(t * 2) * 0.12;
            if (frontBlock) frontBlock.rotation.y = Math.sin(t * 2.5) * 0.15;
          };
        }}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl bg-indigo-950/70 border border-indigo-500/30 p-2.5">
          <strong className="text-indigo-300">Bên trái — Stack (LIFO):</strong>{' '}
          Hiện có <code>[{stackItems.join(', ')}]</code> • Đỉnh <code>top()</code> ={' '}
          <strong className="text-amber-300">{stackItems[stackItems.length - 1] ?? 'rỗng'}</strong>. Dùng cho Ngoặc đúng, DFS!
        </div>
        <div className="rounded-xl bg-teal-950/70 border border-teal-500/30 p-2.5">
          <strong className="text-teal-300">Bên phải — Queue (FIFO):</strong>{' '}
          Hiện có <code>[{queueItems.join(', ')}]</code> • Đầu <code>front()</code> ={' '}
          <strong className="text-emerald-300">{queueItems[0] ?? 'rỗng'}</strong>. Dùng cho Loang BFS tìm đường ngắn nhất!
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. MÔ PHỎNG 3D QUY HOẠCH ĐỘNG 2D TRÊN LƯỚI (DUONGDI — 3D Heightmap)
// ============================================================================
export function DPGrid3DSim({ compact = false }) {
  const grid = [
    [3, 1, 5, 2],
    [2, 8, 1, 4],
    [6, 2, 7, 3],
    [1, 4, 2, 9],
  ];
  const R = 4;
  const C = 4;

  // Precompute DP table and optimal path
  const dp = Array.from({ length: R }, () => Array(C).fill(0));
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const fromTop = r > 0 ? dp[r - 1][c] : 0;
      const fromLeft = c > 0 ? dp[r][c - 1] : 0;
      dp[r][c] = grid[r][c] + Math.max(fromTop, fromLeft);
    }
  }
  const pathSet = new Set();
  let pr = R - 1;
  let pc = C - 1;
  while (true) {
    pathSet.add(`${pr},${pc}`);
    if (pr === 0 && pc === 0) break;
    if (pr === 0) pc--;
    else if (pc === 0) pr--;
    else if (dp[pr - 1][pc] >= dp[pr][pc - 1]) pr--;
    else pc--;
  }

  const [step, setStep] = useState(R * C); // 0..16 cells computed
  const activeR = step > 0 && step <= R * C ? Math.floor((step - 1) / C) : -1;
  const activeC = step > 0 && step <= R * C ? (step - 1) % C : -1;

  return (
    <div className="rounded-2xl border border-violet-300/60 bg-slate-900 text-white p-4 sm:p-5 space-y-3.5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-violet-300">
            Mô phỏng 3D Quy hoạch động 2D (Bài DUONGDI)
          </span>
          <h3 className="text-base sm:text-lg font-extrabold">
            Địa hình 3D: dp[r][c] = a[r][c] + max(dp[r-1][c], dp[r][c-1])
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setStep((s) => (s >= R * C ? 1 : s + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-extrabold text-xs"
          >
            <StepForward className="w-3.5 h-3.5" /> Tính ô tiếp ({step}/{R * C})
          </button>
          <button
            onClick={() => setStep(R * C)}
            className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs"
          >
            Hiện toàn bộ + Đường tối ưu
          </button>
          <button
            onClick={() => setStep(0)}
            className="p-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-slate-800/90 border border-slate-700 px-3.5 py-2 text-xs text-violet-100">
        {step === 0
          ? 'Bấm "Tính ô tiếp" để xem từng cột 3D mọc cao lên theo tổng điểm lớn nhất từ (1,1) đến ô (r,c)!'
          : step < R * C
          ? `Đang tính ô (${activeR + 1}, ${activeC + 1}) có điểm gốc ${grid[activeR][activeC]} → tổng lớn nhất dp[${activeR + 1}][${activeC + 1}] = ${dp[activeR][activeC]}!`
          : `Hoàn tất bảng DP 2D! Tổng điểm lớn nhất tới góc (4, 4) là ${dp[R - 1][C - 1]} điểm (các cột màu vàng kim là đường đi tối ưu!).`}
      </div>

      <ThreeCanvas
        height={compact ? 300 : 370}
        cameraPos={[9.5, 10.5, 10.5]}
        target={[0, 2, 0]}
        deps={[step]}
        onBuildScene={(group) => {
          const goldCols = [];
          for (let r = 0; r < R; r++) {
            for (let c = 0; c < C; c++) {
              const idx = r * C + c + 1;
              const computed = idx <= step;
              const isCurrent = idx === step && step < R * C;
              const onOptPath = step === R * C && pathSet.has(`${r},${c}`);
              const h = computed ? Math.max(0.4, dp[r][c] * 0.22) : 0.25;
              const color = onOptPath
                ? '#fbbf24'
                : isCurrent
                ? '#38bdf8'
                : computed
                ? '#6366f1'
                : '#334155';

              const col = new THREE.Mesh(
                new THREE.BoxGeometry(1.55, h, 1.55),
                new THREE.MeshStandardMaterial({
                  color,
                  emissive: onOptPath ? '#d97706' : isCurrent ? '#0284c7' : '#000000',
                  emissiveIntensity: onOptPath ? 0.5 : isCurrent ? 0.5 : 0,
                  roughness: 0.3,
                })
              );
              col.position.set((c - 1.5) * 2.0, h / 2, (r - 1.5) * 2.0);
              group.add(col);
              if (onOptPath) goldCols.push(col);
            }
          }
          return (t) => {
            goldCols.forEach((c, i) => {
              c.material.emissiveIntensity = 0.4 + 0.25 * Math.sin(t * 3 - i * 0.5);
            });
          };
        }}
      />

      <p className="text-xs text-slate-300 leading-relaxed">
        💡 <strong>Vì sao dùng DP thay vì Đệ quy?</strong> Nếu đi đệ quy thử mọi đường sang Phải/Xuống trên lưới 100×100 sẽ mất O(2²⁰⁰) (TLE mãi mãi). Nhờ lưu <code>dp[r][c]</code>, mỗi ô chỉ tính ĐÚNG 1 LẦN từ 2 ô hàng xóm phía trên & bên trái → chỉ mất O(N×M)!
      </p>
    </div>
  );
}

// ============================================================================
// 5. MÔ PHỎNG 3D LOANG BFS TRÊN MÊ CUNG LƯỚI (LOANGBFS — 3D Wavefront)
// ============================================================================
export function BFS3DSim({ compact = false }) {
  const maze = [
    'S..#..',
    '.#.#..',
    '.#....',
    '..###.',
    '#...#.',
    '..#..E',
  ];
  const R = maze.length;
  const C = maze[0].length;

  // Precompute BFS distances & shortest path
  const dist = Array.from({ length: R }, () => Array(C).fill(-1));
  const parent = Array.from({ length: R }, () => Array(C).fill(null));
  const q = [[0, 0]];
  dist[0][0] = 0;
  let maxDist = 0;
  const dr = [-1, 1, 0, 0];
  const dc = [0, 0, -1, 1];
  while (q.length > 0) {
    const [r, c] = q.shift();
    maxDist = Math.max(maxDist, dist[r][c]);
    for (let k = 0; k < 4; k++) {
      const nr = r + dr[k];
      const nc = c + dc[k];
      if (nr >= 0 && nr < R && nc >= 0 && nc < C && maze[nr][nc] !== '#' && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        parent[nr][nc] = [r, c];
        q.push([nr, nc]);
      }
    }
  }
  const shortestPath = new Set();
  let cur = [R - 1, C - 1];
  while (cur) {
    shortestPath.add(`${cur[0]},${cur[1]}`);
    cur = parent[cur[0]][cur[1]];
  }
  const goalDist = dist[R - 1][C - 1];

  const [wave, setWave] = useState(goalDist);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setWave((w) => {
        if (w >= goalDist) {
          setPlaying(false);
          return goalDist;
        }
        return w + 1;
      });
    }, 550);
    return () => clearInterval(id);
  }, [playing, goalDist]);

  return (
    <div className="rounded-2xl border border-emerald-300/60 bg-slate-900 text-white p-4 sm:p-5 space-y-3.5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
            Mô phỏng 3D Đồ thị & Hàng đợi Queue (Bài LOANGBFS)
          </span>
          <h3 className="text-base sm:text-lg font-extrabold">
            Sóng Loang BFS 3D — Tìm Đường Đi Ngắn Nhất Trên Mê Cung
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (wave >= goalDist) setWave(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Tạm dừng' : 'Phát sóng loang'}
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setWave((w) => (w >= goalDist ? 0 : w + 1));
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs"
          >
            <StepForward className="w-3.5 h-3.5" /> Tầng d = {wave}/{goalDist}
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-slate-800/90 border border-slate-700 px-3.5 py-2 text-xs text-emerald-100">
        {wave < goalDist
          ? `Đang loang tới khoảng cách d = ${wave} bước từ điểm xuất phát S (xanh lá). Các ô cùng tầng màu xanh dương được đưa vào Queue!`
          : `ĐÃ CHẠM ĐÍCH E sau đúng ${goalDist} bước! Đường màu vàng rực là đường đi ngắn nhất nhờ tính chất loang từng tầng của BFS!`}
      </div>

      <ThreeCanvas
        height={compact ? 300 : 370}
        cameraPos={[10, 11.5, 11.5]}
        target={[0, 0.8, 0]}
        deps={[wave]}
        onBuildScene={(group) => {
          const beacons = [];
          for (let r = 0; r < R; r++) {
            for (let c = 0; c < C; c++) {
              const x = (c - (C - 1) / 2) * 1.7;
              const z = (r - (R - 1) / 2) * 1.7;
              const ch = maze[r][c];
              if (ch === '#') {
                const wall = new THREE.Mesh(
                  new THREE.BoxGeometry(1.5, 2.2, 1.5),
                  new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 })
                );
                wall.position.set(x, 1.1, z);
                group.add(wall);
              } else {
                const d = dist[r][c];
                const reached = d >= 0 && d <= wave;
                const onPath = wave >= goalDist && shortestPath.has(`${r},${c}`);
                const isFrontier = d === wave && wave < goalDist;
                const color =
                  ch === 'S'
                    ? '#10b981'
                    : ch === 'E'
                    ? '#f59e0b'
                    : onPath
                    ? '#fbbf24'
                    : isFrontier
                    ? '#38bdf8'
                    : reached
                    ? '#1d4ed8'
                    : '#1e293b';
                const tileH = onPath ? 0.75 : isFrontier ? 0.6 : reached ? 0.35 : 0.16;

                const tile = new THREE.Mesh(
                  new THREE.BoxGeometry(1.48, tileH, 1.48),
                  new THREE.MeshStandardMaterial({
                    color,
                    emissive: onPath || isFrontier || ch === 'S' || ch === 'E' ? color : '#000000',
                    emissiveIntensity: onPath ? 0.55 : isFrontier ? 0.5 : ch === 'S' || ch === 'E' ? 0.4 : 0,
                  })
                );
                tile.position.set(x, tileH / 2, z);
                group.add(tile);
                if (ch === 'S' || ch === 'E') {
                  const orb = new THREE.Mesh(
                    new THREE.OctahedronGeometry(0.42),
                    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8 })
                  );
                  orb.position.set(x, 1.5, z);
                  group.add(orb);
                  beacons.push(orb);
                }
              }
            }
          }
          return (t) => {
            beacons.forEach((b, i) => {
              b.rotation.y = t * 2 + i;
              b.position.y = 1.5 + Math.sin(t * 3 + i) * 0.15;
            });
          };
        }}
      />

      <p className="text-xs text-slate-300 leading-relaxed">
        💡 <strong>Tại sao BFS (Queue) luôn tìm được đường ngắn nhất trên lưới không trọng số?</strong> Vì hàng đợi FIFO xử lý xong HẾT tất cả ô cách S đúng 1 bước, rồi mới tới 2 bước, 3 bước... Do đó lần ĐẦU TIÊN chạm tới đích E chắc chắn là số bước ít nhất!
      </p>
    </div>
  );
}

// ============================================================================
// 6. MÔ PHỎNG 3D SẮP XẾP CỘT (3D SORTING ARENA)
// ============================================================================
export function Sorting3DSim({ compact = false }) {
  const initialArr = [7, 2, 9, 4, 1, 8, 5, 3, 6];
  // Precompute Selection Sort steps
  const frames = [];
  const a = [...initialArr];
  frames.push({ arr: [...a], i: -1, j: -1, minIdx: -1, sortedUntil: -1, note: 'Mảng ban đầu chưa sắp xếp. Bấm "Bước tiếp" hoặc "Tự chạy" để xem từng cột 3D hoán đổi!' });
  for (let i = 0; i < a.length - 1; i++) {
    let minIdx = i;
    for (let j = i + 1; j < a.length; j++) {
      if (a[j] < a[minIdx]) minIdx = j;
    }
    frames.push({ arr: [...a], i, j: minIdx, minIdx, sortedUntil: i - 1, note: `Tìm thấy giá trị nhỏ nhất đoạn [${i}..${a.length - 1}] là ${a[minIdx]} tại vị trí ${minIdx} → chuẩn bị đổi chỗ với vị trí ${i}!` });
    [a[i], a[minIdx]] = [a[minIdx], a[i]];
    frames.push({ arr: [...a], i, j: minIdx, minIdx: i, sortedUntil: i, note: `Đã đưa ${a[i]} về đúng vị trí ${i}! Đoạn [0..${i}] đã có thứ tự chuẩn (màu xanh lá).` });
  }
  frames.push({ arr: [...a], i: -1, j: -1, minIdx: -1, sortedUntil: a.length - 1, note: 'Hoàn tất sắp xếp tăng dần! (Khi đi thi HSG với N ≤ 10⁵, hãy dùng std::sort O(N log N)!)' });

  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const cur = frames[idx];

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setIdx((v) => {
        if (v >= frames.length - 1) {
          setPlaying(false);
          return v;
        }
        return v + 1;
      });
    }, 650);
    return () => clearInterval(id);
  }, [playing, frames.length]);

  return (
    <div className="rounded-2xl border border-sky-300/60 bg-slate-900 text-white p-4 sm:p-5 space-y-3.5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
            Mô phỏng 3D Sắp xếp Mảng
          </span>
          <h3 className="text-base sm:text-lg font-extrabold">
            Đấu trường Cột 3D — Trực quan hóa Sắp xếp Tăng Dần
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (idx >= frames.length - 1) setIdx(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Tạm dừng' : 'Tự chạy'}
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setIdx((v) => Math.min(frames.length - 1, v + 1));
            }}
            disabled={idx >= frames.length - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs disabled:opacity-40"
          >
            <StepForward className="w-3.5 h-3.5" /> Bước ({idx}/{frames.length - 1})
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setIdx(0);
            }}
            className="p-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-slate-800/90 border border-slate-700 px-3.5 py-2 text-xs text-sky-100">
        {cur.note}
      </div>

      <ThreeCanvas
        height={compact ? 290 : 350}
        cameraPos={[0, 8.5, 16]}
        target={[0, 2.5, 0]}
        deps={[idx]}
        onBuildScene={(group) => {
          cur.arr.forEach((v, i) => {
            const x = (i - (cur.arr.length - 1) / 2) * 1.75;
            const h = v * 0.72;
            const isSorted = i <= cur.sortedUntil;
            const isHighlight = i === cur.i || i === cur.j;
            const color = isHighlight ? '#fbbf24' : isSorted ? '#10b981' : '#6366f1';
            const bar = new THREE.Mesh(
              new THREE.BoxGeometry(1.15, h, 1.15),
              new THREE.MeshStandardMaterial({
                color,
                emissive: isHighlight ? '#d97706' : isSorted ? '#047857' : '#000000',
                emissiveIntensity: isHighlight ? 0.55 : isSorted ? 0.25 : 0,
                roughness: 0.25,
              })
            );
            bar.position.set(x, h / 2, 0);
            group.add(bar);
          });
        }}
      />
    </div>
  );
}

export function Embedded3DSim({ simKey }) {
  if (simKey === 'tramcb3d') return <TramCB3DSim compact={true} />;
  if (simKey === 'catgo3d') return <CatGo3DSim compact={true} />;
  if (simKey === 'stackqueue3d') return <StackQueue3DSim compact={true} />;
  if (simKey === 'dp2d3d') return <DPGrid3DSim compact={true} />;
  if (simKey === 'bfs3d') return <BFS3DSim compact={true} />;
  if (simKey === 'sort3d') return <Sorting3DSim compact={true} />;
  return null;
}
