"use client";

import { useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

// SceneHost (studio spec §3) + Progressive scene boot (Pattern E): the static composition is
// server-rendered first, the WebGL scene loads client-only and fades in over it (mediaReadyFade,
// 500ms). Falls back to the static composition when WebGL is unavailable, the context is lost,
// or reduced motion is on. Rendering pauses while the host is offscreen or the tab is hidden.
const SkillScene = dynamic(() => import("./three/skill-scene"), { ssr: false });

let glSupport: boolean | null = null;
function hasWebGL() {
  if (glSupport === null) {
    try {
      const c = document.createElement("canvas");
      glSupport = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      glSupport = false;
    }
  }
  return glSupport;
}
const noop = () => () => {};

type Side = "A" | "B";

export function SceneStage({ mode = "hero", progress = 0, className = "", children, label }: { mode?: "hero" | "progress"; progress?: number; className?: string; children?: ReactNode; label?: string }) {
  const reduce = useReducedMotion();
  const webgl = useSyncExternalStore(noop, hasWebGL, () => false);
  const host = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const scroll = useRef(0);
  const progressRef = useRef(progress);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hovered, setHovered] = useState<Side | null>(null);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    const vis = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      scroll.current = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    };
    const onMove = (e: PointerEvent) => {
      pointer.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    onScroll();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  // CursorFollowerLabel (studio §4 #10 cursorFollow): lerp 1 - e^(-0.03·dtMs), tilt ±7°, fine pointers only.
  useEffect(() => {
    const el = host.current;
    const label = cursor.current;
    if (!el || !label || mode !== "hero" || reduce || !window.matchMedia("(pointer: fine)").matches) return;
    const pos = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let last = performance.now();
    let raf = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target.x = e.clientX - r.left;
      target.y = e.clientY - r.top;
    };
    const tick = (t: number) => {
      const k = 1 - Math.exp(-0.03 * Math.min(100, t - last));
      last = t;
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;
      const tilt = Math.max(-7, Math.min(7, (target.y - pos.y) * 0.3));
      const flip = target.x > el.clientWidth - 140;
      label.style.transform = `translate3d(${pos.x + (flip ? -16 : 16)}px, ${pos.y + 12}px, 0) translateX(${flip ? "-100%" : "0"}) rotate(${flip ? -tilt : tilt}deg)`;
      raf = requestAnimationFrame(tick);
    };
    el.addEventListener("pointermove", move);
    raf = requestAnimationFrame(tick);
    return () => {
      el.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, [mode, reduce]);

  const onHover = useCallback((s: Side | null) => setHovered(s), []);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setFailed(true), []);
  const live = webgl && !reduce && !failed;

  return (
    <div ref={host} className={`relative isolate overflow-hidden ${className}`} data-gl={live ? (ready ? "live" : "boot") : "off"} aria-label={label} role={label ? "img" : undefined}>
      <StaticScene className={`absolute inset-0 transition-opacity duration-500 ease-out ${live && ready ? "opacity-0" : "opacity-100"}`} />
      {live && (
        <div className={`absolute inset-0 transition-opacity duration-500 ease-out ${ready ? "opacity-100" : "opacity-0"} ${hovered ? "cursor-none" : ""}`}>
          <SkillScene mode={mode} active={visible && pageVisible} progress={progressRef} pointer={pointer} scroll={scroll} onHover={onHover} hovered={hovered} onReady={onReady} onFail={onFail} />
        </div>
      )}
      {mode === "hero" && (
        <div ref={cursor} aria-hidden className={`pointer-events-none absolute left-0 top-0 z-10 origin-top-left transition-opacity duration-150 ${hovered ? "opacity-100" : "opacity-0"}`}>
          <span className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-fg px-2.5 py-1 text-xs font-medium text-bg`}>
            <span className={`size-2 rounded-[2px] ${hovered === "B" ? "bg-b-line" : "bg-a-line"}`} />
            {hovered === "B" ? "Skill B" : "Skill A"}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

/** Flat drawing of the same composition, used before WebGL is ready and as the fallback. */
export function StaticScene({ className = "" }: { className?: string }) {
  const page = (x: number, y: number, fill: string, k: number, dir: number) => (
    <g key={`${x}-${k}`} transform={`translate(${x + dir * k * 9} ${y - k * 7}) rotate(${dir * (k - 1.5) * 2.2} 62 80)`}>
      <rect width="124" height="160" rx="5" fill={fill} stroke="var(--fg)" strokeOpacity="0.5" strokeWidth="1" />
      {k === 3 && [24, 38, 52, 66, 80].map((ly, i) => <rect key={ly} x="16" y={ly} width={i === 0 ? 56 : 88 - (i % 3) * 14} height="4" rx="2" fill="var(--fg)" fillOpacity="0.28" />)}
    </g>
  );
  return (
    <svg viewBox="0 0 560 360" preserveAspectRatio="xMidYMid meet" className={className} aria-hidden>
      <g fill="var(--fg)" fillOpacity="0.3">
        {Array.from({ length: 21 * 4 }, (_, i) => {
          const cx = 40 + (i % 21) * 24;
          const row = Math.floor(i / 21);
          return <circle key={i} cx={cx + (row % 2) * 6} cy={300 + row * 12} r={1.3 + row * 0.25} />;
        })}
      </g>
      <g>
        {[0, 1, 2, 3].map((k) => page(78, 120, k === 3 ? "color-mix(in oklab, var(--a-line) 82%, white)" : "var(--a-line)", k, -1))}
        {[0, 1, 2, 3].map((k) => page(358, 120, k === 3 ? "color-mix(in oklab, var(--b-line) 82%, white)" : "var(--b-line)", k, 1))}
      </g>
      <ellipse cx="280" cy="184" rx="26" ry="56" fill="none" stroke="var(--accent)" strokeWidth="7" />
      <ellipse cx="280" cy="184" rx="26" ry="56" fill="none" stroke="var(--fg)" strokeOpacity="0.25" strokeWidth="1" />
      <polygon points="280,170 292,184 280,198 268,184" fill="var(--fg)" />
    </svg>
  );
}
