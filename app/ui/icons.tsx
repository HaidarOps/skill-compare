import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({ width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, ...p });

export const ArrowRight = (p: P) => <svg {...base(p)}><path d="M3 8h10M9 4l4 4-4 4" /></svg>;
export const ArrowLeft = (p: P) => <svg {...base(p)}><path d="M13 8H3M7 4 3 8l4 4" /></svg>;
export const ChevronDown = (p: P) => <svg {...base(p)}><path d="m4 6 4 4 4-4" /></svg>;
export const ChevronUp = (p: P) => <svg {...base(p)}><path d="m4 10 4-4 4 4" /></svg>;
export const Check = (p: P) => <svg {...base(p)}><path d="m3.5 8.5 3 3 6-7" /></svg>;
export const Cross = (p: P) => <svg {...base(p)}><path d="m4.5 4.5 7 7M11.5 4.5l-7 7" /></svg>;
export const Upload = (p: P) => <svg {...base(p)}><path d="M8 10.5V3M5 6l3-3 3 3M3 11v1.5A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V11" /></svg>;
export const Sparkle = (p: P) => <svg {...base(p)}><path d="M8 2.5 9.2 6.8 13.5 8l-4.3 1.2L8 13.5 6.8 9.2 2.5 8l4.3-1.2z" /></svg>;
export const Stop = (p: P) => <svg {...base(p)}><rect x="4" y="4" width="8" height="8" rx="1.5" /></svg>;
export const Pencil = (p: P) => <svg {...base(p)}><path d="M10.5 3.5 12.5 5.5 6 12H4v-2z" /></svg>;
export const Rerun = (p: P) => <svg {...base(p)}><path d="M13 8a5 5 0 1 1-1.6-3.7M13 3v2.5h-2.5" /></svg>;
export const Sliders = (p: P) => <svg {...base(p)}><path d="M3 5h6M12 5h1M3 11h1M7 11h6" /><circle cx="10.5" cy="5" r="1.5" /><circle cx="5.5" cy="11" r="1.5" /></svg>;
export const Code = (p: P) => <svg {...base(p)}><path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" /></svg>;
export const File = (p: P) => <svg {...base(p)}><path d="M9 2H4.5A1.5 1.5 0 0 0 3 3.5v9A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V6z" /><path d="M9 2v4h4" /></svg>;
export const Warning = (p: P) => <svg {...base(p)}><path d="M8 2.5 14 13H2z" /><path d="M8 6.5v3M8 11.2v.1" /></svg>;
export const Dot = (p: P) => <svg {...base(p)} stroke="none" fill="currentColor"><circle cx="8" cy="8" r="3" /></svg>;
