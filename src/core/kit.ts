export const TAU = Math.PI * 2
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const ease = (k: number) => { const c = clamp(k); return c * c * (3 - 2 * c) }
export const move = (t: number, a: number, b: number) => ease(seg(t, a, b))
export const swell = (t: number) => (1 - Math.cos(t * TAU)) / 2
export const frac = (v: number) => v - Math.floor(v)
export const scatter = (i: number, salt = 0) => frac(Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453)
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
