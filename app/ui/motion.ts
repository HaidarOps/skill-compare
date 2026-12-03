// Shared motion presets. Values come from the product spec §4 (springs, stagger, easings)
// and the studio spec §4 (entry/exit tweens, damping) so every component speaks the same rhythm.

/** Small UI swaps: label swaps, success pops, presses. */
export const springSnappy = { type: "spring", stiffness: 676, damping: 45 } as const;
/** Entrances and reveals. */
export const springSoft = { type: "spring", stiffness: 324, damping: 31 } as const;
/** Stagger unit between siblings. */
export const STAGGER = 0.05;

export const easeOutStrong = [0.23, 1, 0.32, 1] as const;
export const easeDrawer = [0.32, 0.72, 0, 1] as const;
export const easeDecel = [0.2, 0, 0, 1] as const;
/** Studio entries / exits. */
export const entry = { duration: 0.25, ease: [0.215, 0.61, 0.355, 1] } as const;
export const exit = { duration: 0.15, ease: [0.55, 0.085, 0.68, 0.53] } as const;

/** Frame-rate independent exponential damping: x += (target - x) * (1 - e^(-k*dt)). */
export const damp = (x: number, target: number, k: number, dt: number) => x + (target - x) * (1 - Math.exp(-k * Math.min(dt, 0.1)));
