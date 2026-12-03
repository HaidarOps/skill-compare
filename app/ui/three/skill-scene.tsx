"use client";

// Procedural 3D accent: two stacks of "pages" (skill A and skill B) facing a slowly turning verdict
// ring, over a dot-grid floor. No models, textures or HDRIs, only three's built-in geometry.
//
// Studio spec patterns used (§4, §5):
// - heroPointerOrbit: pointer shaped by sign(x)|x|^2.5, camera yaw/pitch damped (k = 5)
// - heroScrollDolly: hero scroll progress pushes the camera in (k = 6)
// - springHover3D (lite): hovered stack lifts and turns toward the camera; the other desaturates
// - Pattern C feel via crisp ink edges (EdgesGeometry) instead of a full inverted hull
// - dpr capped at 2, frameloop switched off by the host while offscreen or the tab is hidden
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { damp } from "../motion";

export type SceneMode = "hero" | "progress";
type Side = "A" | "B";
type Palette = { a: string; b: string; accent: string; ink: string; muted: string; bg: string };

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
  return { a: v("--a-line", "#6574dc"), b: v("--b-line", "#e0783f"), accent: v("--accent", "#c8f04a"), ink: v("--fg", "#16171a"), muted: v("--muted-fg", "#5f6159"), bg: v("--scene-bg", "#eeeee7") };
}

const PAGE = { w: 1.25, h: 1.6, d: 0.07 };
const PAGES = 4;

function usePageGeometry() {
  return useMemo(() => {
    const body = new RoundedBoxGeometry(PAGE.w, PAGE.h, PAGE.d, 3, 0.035);
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(PAGE.w, PAGE.h, PAGE.d));
    // three short "text lines" on the top page, as flat quads
    const line = new THREE.PlaneGeometry(1, 0.045);
    return { body, edges, line };
  }, []);
}

function Stack({ side, palette, geo, hovered, otherHovered, onHover, mode, progress, interactive }: {
  side: Side;
  palette: Palette;
  geo: ReturnType<typeof usePageGeometry>;
  hovered: boolean;
  otherHovered: boolean;
  onHover: (s: Side | null) => void;
  mode: SceneMode;
  progress: RefObject<number>;
  interactive: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const dir = side === "A" ? -1 : 1;
  const base = useMemo(() => new THREE.Color(side === "A" ? palette.a : palette.b), [side, palette]);
  const grey = useMemo(() => new THREE.Color(palette.muted), [palette]);
  const tints = useMemo(() => Array.from({ length: PAGES }, (_, i) => base.clone().lerp(new THREE.Color("#ffffff"), i === PAGES - 1 ? 0.18 : 0.04 * i)), [base]);
  const mats = useMemo(() => tints.map((c) => new THREE.MeshStandardMaterial({ color: c.clone(), roughness: 0.45, metalness: 0 })), [tints]);
  const edgeMat = useMemo(() => new THREE.LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.55 }), [palette]);
  const lineMat = useMemo(() => new THREE.MeshBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.32 }), [palette]);
  const state = useRef({ lift: 0, turn: 0, sat: 1, x: dir * 1.45 });

  useEffect(() => () => {
    mats.forEach((m) => m.dispose());
    edgeMat.dispose();
    lineMat.dispose();
  }, [mats, edgeMat, lineMat]);

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;
    const s = state.current;
    const t = clock.elapsedTime;
    // springHover3D-lite: lift + turn toward the camera on hover, desaturate when the other is hovered
    s.lift = damp(s.lift, hovered ? 0.16 : 0, hovered ? 13.5 : 22, dt);
    s.turn = damp(s.turn, hovered ? 1 : 0, 10, dt);
    s.sat = damp(s.sat, otherHovered ? 0.2 : 1, 8, dt);
    const p = progress.current ?? 0;
    const targetX = mode === "progress" ? dir * (1.6 - 0.75 * p) : dir * 1.45;
    s.x = damp(s.x, targetX, 3, dt);
    g.position.set(s.x, 0.05 + Math.sin(t * 0.9 + dir) * 0.045 + s.lift, 0);
    g.rotation.set(-0.08, -dir * (0.42 - 0.25 * s.turn), dir * 0.05);
    mats.forEach((m, i) => m.color.copy(tints[i]).lerp(grey, 1 - s.sat));
    g.children.forEach((page, i) => {
      if (!(page instanceof THREE.Group)) return;
      page.rotation.z = dir * (i - PAGES / 2) * (0.035 + 0.012 * Math.sin(t * 0.7 + i));
    });
  });

  return (
    <group
      ref={group}
      onPointerOver={interactive ? (e) => (e.stopPropagation(), onHover(side)) : undefined}
      onPointerOut={interactive ? () => onHover(null) : undefined}
    >
      {mats.map((m, i) => (
        <group key={i} position={[0, 0, (i - PAGES + 1) * 0.15]}>
          <mesh geometry={geo.body} material={m} />
          <lineSegments geometry={geo.edges} material={edgeMat} />
          {i === PAGES - 1 &&
            [0.5, 0.36, 0.22, 0.08, -0.06].map((y, k) => (
              <mesh key={k} geometry={geo.line} material={lineMat} position={[-0.12 + (k % 2) * 0.05, y + 0.12, PAGE.d / 2 + 0.002]} scale={[k === 0 ? 0.55 : 0.8 - (k % 3) * 0.12, 1, 1]} />
            ))}
        </group>
      ))}
    </group>
  );
}

function Verdict({ palette, mode, progress }: { palette: Palette; mode: SceneMode; progress: RefObject<number> }) {
  const ring = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null);
  const spin = useRef({ speed: 0, angle: 0 });
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const p = progress.current ?? 0;
    const st = spin.current;
    // hero: a quiet yaw wobble that keeps the ring readable; progress: a steady spin that settles when done
    const running = mode === "progress" && p < 1;
    st.speed = damp(st.speed, running ? 1.6 : 0, 2, dt);
    st.angle += st.speed * dt;
    if (!running) st.angle = damp(st.angle, Math.round(st.angle / Math.PI) * Math.PI, 2, dt);
    if (ring.current) {
      ring.current.rotation.set(0.18 + Math.sin(t * 0.5) * 0.04, st.angle + Math.sin(t * 0.6) * 0.45, 0);
    }
    if (core.current) {
      core.current.position.y = Math.sin(t * 1.3) * 0.05;
      core.current.rotation.y += dt * 0.6;
    }
  });
  return (
    <group position={[0, 0.08, 0.1]}>
      <mesh ref={ring}>
        <torusGeometry args={[0.5, 0.035, 20, 96]} />
        <meshStandardMaterial color={palette.accent} roughness={0.35} metalness={0} emissive={palette.accent} emissiveIntensity={0.3} />
      </mesh>
      <mesh ref={core}>
        <icosahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial color={palette.ink} roughness={0.5} flatShading />
      </mesh>
    </group>
  );
}

function DotFloor({ palette }: { palette: Palette }) {
  const geo = useMemo(() => {
    const pts: number[] = [];
    for (let x = -10; x <= 10; x++) for (let z = -5; z <= 3; z++) pts.push(x * 0.36, 0, z * 0.36);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <points geometry={geo} position={[0, -1.15, 0]}>
      <pointsMaterial color={palette.ink} size={0.028} sizeAttenuation transparent opacity={0.35} />
    </points>
  );
}

function Rig({ pointer, scroll, mode }: { pointer: RefObject<{ x: number; y: number }>; scroll: RefObject<number>; mode: SceneMode }) {
  const { camera, size } = useThree();
  const s = useRef({ yaw: 0, pitch: 0, dist: 6.2 });
  useFrame((_, dt) => {
    const shape = (v: number) => Math.sign(v) * Math.abs(v) ** 2.5;
    const px = pointer.current?.x ?? 0;
    const py = pointer.current?.y ?? 0;
    const st = s.current;
    st.yaw = damp(st.yaw, shape(px) * THREE.MathUtils.degToRad(9), 5, dt);
    st.pitch = damp(st.pitch, shape(py) * THREE.MathUtils.degToRad(4), 5, dt);
    // keep the composition's width in frame on narrow aspects
    const aspect = size.width / Math.max(1, size.height);
    const fit = aspect < 1.25 ? 1.25 / aspect : 1;
    const base = (mode === "progress" ? 8.2 : 7.6) * Math.min(fit, 1.9);
    st.dist = damp(st.dist, base * (1 - 0.3 * (scroll.current ?? 0)), 6, dt);
    const pitch = 0.16 + st.pitch;
    camera.position.set(Math.sin(st.yaw) * st.dist * Math.cos(pitch), Math.sin(pitch) * st.dist + 0.2, Math.cos(st.yaw) * st.dist * Math.cos(pitch));
    camera.lookAt(0, -0.05, 0);
  });
  return null;
}

export default function SkillScene({
  mode = "hero",
  active,
  progress,
  pointer,
  scroll,
  onHover,
  hovered,
  onReady,
  onFail,
}: {
  mode?: SceneMode;
  active: boolean;
  progress: RefObject<number>;
  pointer: RefObject<{ x: number; y: number }>;
  scroll: RefObject<number>;
  onHover: (s: Side | null) => void;
  hovered: Side | null;
  onReady: () => void;
  onFail: () => void;
}) {
  const palette = usePalette();
  const geo = usePageGeometry();
  useEffect(() => () => {
    geo.body.dispose();
    geo.edges.dispose();
    geo.line.dispose();
  }, [geo]);

  return (
    <Canvas
      aria-hidden
      dpr={[1, 2]}
      flat
      frameloop={active ? "always" : "never"}
      camera={{ fov: 32, position: [0, 1, 6.2], near: 0.1, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener("webglcontextlost", onFail, { once: true });
        requestAnimationFrame(onReady);
      }}
      style={{ position: "absolute", inset: 0 }}
    >
      <hemisphereLight args={["#ffffff", "#5d6b85", 1.7]} />
      <directionalLight position={[-3, 4, 5]} intensity={1.6} />
      <directionalLight position={[4, 1, -2]} intensity={0.5} />
      <Rig pointer={pointer} scroll={scroll} mode={mode} />
      {(["A", "B"] as const).map((side) => (
        <Stack key={side} side={side} palette={palette} geo={geo} hovered={hovered === side} otherHovered={hovered !== null && hovered !== side} onHover={onHover} mode={mode} progress={progress} interactive={mode === "hero"} />
      ))}
      <Verdict palette={palette} mode={mode} progress={progress} />
      <DotFloor palette={palette} />
    </Canvas>
  );
}

/** Theme colours from the CSS tokens; re-read when the colour scheme flips. */
function usePalette() {
  const [palette, setPalette] = useState<Palette>(readPalette);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setPalette(readPalette());
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return palette;
}
