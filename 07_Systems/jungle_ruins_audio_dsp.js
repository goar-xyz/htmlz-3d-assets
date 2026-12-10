import { Script } from 'playcanvas';
import { makeRng, clamp, lerp, smoothstep } from './jungle_ruins_noise.js';

export const TAU = Math.PI * 2;
export const dbToGain = (db) => Math.pow(10, db / 20);
export const rrange = (rng, a, b) => a + rng() * (b - a);
export const expRand = (rng, mean) => -Math.log(Math.max(1e-7, 1 - rng())) * mean;

export function biquad(kind, sr, f0, Q = 0.707, dbGain = 0) {
  const w0 = TAU * Math.min(f0, sr * 0.45) / sr;
  const c = Math.cos(w0), s = Math.sin(w0);
  const alpha = s / (2 * Q);
  const A = Math.pow(10, dbGain / 40);
  let b0, b1, b2, a0, a1, a2;
  switch (kind) {
    case 'lp': b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + alpha; a1 = -2 * c; a2 = 1 - alpha; break;
    case 'hp': b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + alpha; a1 = -2 * c; a2 = 1 - alpha; break;
    case 'bp': b0 = alpha; b1 = 0; b2 = -alpha; a0 = 1 + alpha; a1 = -2 * c; a2 = 1 - alpha; break;
    case 'notch': b0 = 1; b1 = -2 * c; b2 = 1; a0 = 1 + alpha; a1 = -2 * c; a2 = 1 - alpha; break;
    case 'peak':
      b0 = 1 + alpha * A; b1 = -2 * c; b2 = 1 - alpha * A;
      a0 = 1 + alpha / A; a1 = -2 * c; a2 = 1 - alpha / A; break;
    default: throw new Error(`Unknown biquad kind: ${kind}`);
  }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

export function onePoleLP(sr, fc) {
  const a = Math.exp(-TAU * fc / sr);
  let y = 0;
  return (x) => { y = (1 - a) * x + a * y; return y; };
}

export function makePink(rng) {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  return () => {
    const w = rng() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    const out = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
    return out;
  };
}

export function normalize(buf, peak = 0.9) {
  let m = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    if (a > m) m = a;
  }
  if (m < 1e-9) return buf;
  const g = peak / m;
  for (let i = 0; i < buf.length; i++) buf[i] *= g;
  return buf;
}

export function loopify(buf, sr, fadeSec = 0.08) {
  const n = Math.min((sr * fadeSec) | 0, (buf.length / 4) | 0);
  if (n <= 1) return buf;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const a = Math.cos(t * Math.PI * 0.5);
    const b = Math.sin(t * Math.PI * 0.5);
    const j = buf.length - n + i;
    const head = buf[i];
    const tail = buf[j];
    buf[i] = head * b + tail * a;
    buf[j] = tail * b + head * a;
  }
  return buf;
}

export function makeGesture(seed) {
  const rng = makeRng(seed);
  const modes = Array.from({ length: 4 }, (_, i) => ({
    f: (0.04 + rng() * 0.09) * (1 + i * 0.37),
    p: rng() * TAU,
  }));
  return (t) => {
    let s = 0;
    for (let i = 0; i < modes.length; i++) s += Math.sin(TAU * modes[i].f * t + modes[i].p);
    return clamp(0.5 + s * 0.18, 0, 1);
  };
}

export function panGains(p) {
  const a = (clamp(p, -1, 1) + 1) * Math.PI * 0.25;
  return [Math.cos(a), Math.sin(a)];
}

export class JungleRuinsAudioDsp extends Script {
  static scriptName = 'jungleRuinsAudioDsp';

  initialize() {
    this.gesture = makeGesture(7311);
  }

  sampleGesture(t) {
    return this.gesture(t);
  }
}

export { makeRng, clamp, lerp, smoothstep };
