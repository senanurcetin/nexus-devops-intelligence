'use client';

/**
 * 3D view of the already loaded public samples (max 10 runs / 5 PRs).
 * Decorative twin of the tables below: it adds no data, makes no requests
 * and is hidden from assistive tech, which gets the text summary instead.
 */
import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';

export type SignalTone = 'good' | 'bad' | 'wait' | 'neutral';
export type SignalBar = { key: string; label: string; count: number; tone: SignalTone };

const toneColor: Record<SignalTone, string> = {
  good: '#34d399',
  bad: '#fb7185',
  wait: '#fbbf24',
  neutral: '#94a3b8',
};

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => true,
  );
}

type PlacedBar = SignalBar & { x: number; z: number; height: number };

/** Lays two groups on a shallow arc: workflow outcomes left, PR buckets right. */
export function placeSignalBars(workflow: SignalBar[], pulls: SignalBar[]): PlacedBar[] {
  const max = Math.max(1, ...workflow.map(b => b.count), ...pulls.map(b => b.count));
  const place = (bars: SignalBar[], from: number, to: number) => bars.map((bar, i) => {
    const angle = bars.length === 1 ? (from + to) / 2 : from + (to - from) * (i / (bars.length - 1));
    return {
      ...bar,
      x: Math.sin(angle) * 2.55,
      z: -Math.cos(angle) * 2.55 + 1.2,
      height: 0.18 + (bar.count / max) * 2.2,
    };
  });
  return [...place(workflow, -1.25, -0.3), ...place(pulls, 0.3, 1.35)];
}

function Bar({ bar, active, onHover }: { bar: PlacedBar; active: boolean; onHover: (key: string | null) => void }) {
  const mesh = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (!mesh.current) return;
    const target = bar.height;
    const current = mesh.current.scale.y;
    mesh.current.scale.y = current + (target - current) * Math.min(1, delta * 4);
    mesh.current.position.y = mesh.current.scale.y / 2;
  });
  const color = toneColor[bar.tone];
  return (
    <group position={[bar.x, 0, bar.z]}>
      <mesh ref={mesh} scale={[1, 0.01, 1]}
        onPointerOver={e => { e.stopPropagation(); onHover(bar.key); }}
        onPointerOut={() => onHover(null)}>
        <boxGeometry args={[0.42, 1, 0.42]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 1.1 : 0.45}
          roughness={0.35} metalness={0.2} transparent opacity={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[0.32, 0.38, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

function Core({ alert, animate }: { alert: boolean; animate: boolean }) {
  const mesh = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (!animate || !mesh.current) return;
    mesh.current.rotation.y += delta * 0.35;
    mesh.current.rotation.x += delta * 0.12;
  });
  const color = alert ? '#fb7185' : '#4ea8ff';
  return (
    <group position={[0, 1.1, -0.6]}>
      <mesh ref={mesh}>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} wireframe />
      </mesh>
      <pointLight color={color} intensity={6} distance={6} />
    </group>
  );
}

function Scene({ bars, alert, animate, active, onHover }: {
  bars: PlacedBar[]; alert: boolean; animate: boolean; active: string | null; onHover: (key: string | null) => void;
}) {
  const group = useRef<Group>(null);
  useFrame(state => {
    if (!animate || !group.current) return;
    group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.22;
  });
  return (
    <group ref={group}>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 6, 4]} intensity={1.1} />
      <gridHelper args={[12, 24, '#1e3a5f', '#132033']} position={[0, 0, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, -0.6]}>
        <ringGeometry args={[1.05, 1.12, 64]} />
        <meshBasicMaterial color="#4ea8ff" transparent opacity={0.35} />
      </mesh>
      <Core alert={alert} animate={animate} />
      {bars.map(bar => <Bar key={bar.key} bar={bar} active={active === bar.key} onHover={onHover} />)}
    </group>
  );
}

export default function NexusenaSignalScene({ workflow, pulls, summary }: {
  workflow: SignalBar[]; pulls: SignalBar[]; summary: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const bars = useMemo(() => placeSignalBars(workflow, pulls), [workflow, pulls]);
  const alert = [...workflow, ...pulls].some(b => b.tone === 'bad' && b.count > 0);
  const activeBar = bars.find(b => b.key === active);

  return (
    <figure className="nexusena-devops-signal-scene" data-motion={reducedMotion ? 'reduced' : 'full'}>
      <div className="nexusena-devops-signal-canvas" aria-hidden="true">
        <Canvas dpr={[1, 1.75]} camera={{ position: [0, 3.2, 6.9], fov: 40 }}
          frameloop={reducedMotion ? 'demand' : 'always'}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
          fallback={<div className="nexusena-devops-signal-fallback" />}
          onCreated={({ camera }) => camera.lookAt(0, 0.8, 0)}>
          <Scene bars={bars} alert={alert} animate={!reducedMotion} active={active} onHover={setActive} />
        </Canvas>
      </div>
      <figcaption className="nexusena-devops-signal-caption">
        <span className="sr-only">{summary}</span>
        <span aria-hidden="true">
          {activeBar ? `${activeBar.label} · ${activeBar.count}` : 'Workflow runs ← · → Open PRs'}
        </span>
      </figcaption>
    </figure>
  );
}
