import { Script, Vec3 } from 'playcanvas';

const PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, v) => {
  const t = clamp((v - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const deg = (d) => (d * PI) / 180;
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const NODES = [
  { p: [10, 3.2, 135], h: 270, tag: 'station' },
  { p: [-10, 3.2, 135], h: 270, tag: 'feed' },
  { p: [-29, 3.6, 127], h: 325, tag: 'feed' },
  { p: [-34, 4.1, 102], h: 360, tag: 'feed' },
  { p: [-34, 4.8, 70], h: 360, tag: 'lift' },
  { p: [-34, 59.5, -18], h: 360, pitch: 35, tag: 'lift' },
  { p: [-34, 64.0, -34], h: 358, pitch: 0, tag: 'top' },
  { p: [-32.5, 62.6, -42], h: 350, pitch: -28, tag: 'drop' },
  { p: [-25, 22.0, -64], h: 344, pitch: -68, tag: 'drop' },
  { p: [-19, 3.0, -76], h: 348, pitch: 0, tag: 'drop' },
  { p: [-15.0, 2.8, -86], h: 354, tag: 'loop' },
  { p: [-14.0, 2.8, -94], h: 358, tag: 'straight' },
  { p: [-14.0, 2.8, -110], h: 360, tag: 'straight' },
  { p: [-10, 14.0, -142], h: 392, roll: 50, tag: 'hill' },
  { p: [6, 36.0, -146], h: 452, roll: 72, tag: 'hill' },
  { p: [22, 15.0, -130], h: 525, roll: 36, tag: 'hill' },
  { p: [25, 3.5, -108], h: 560, tag: 'hill' },
  { p: [24, 3.4, -84], h: 560, tag: 'tunnel' },
  { p: [18, 3.3, -46], h: 550, roll: -18, tag: 'tunnel' },
  { p: [21, 3.4, -18], h: 525, tag: 'tunnel' },
  { p: [29, 12.0, 6], h: 505, roll: -35, tag: 'lake' },
  { p: [46, 26.0, 12], h: 450, roll: 25, tag: 'lake' },
  { p: [62, 18.0, -6], h: 400, roll: 50, tag: 'lake' },
  { p: [66, 3.1, -30], h: 382, roll: 45, tag: 'lake' },
  { p: [56, 4.6, -54], h: 490, roll: 55, tag: 'lake' },
  { p: [36, 17.5, -56], h: 540, roll: 25, tag: 'lake' },
  { p: [26, 23.0, -34], h: 556, roll: -35, tag: 'lake' },
  { p: [34, 15.0, -14], h: 520, roll: -20, tag: 'helix' },
  { p: [60, 16.5, 4], h: 445, roll: 55, tag: 'helix' },
  { p: [78, 12.0, 32], h: 382, roll: 50, tag: 'helix' },
  { p: [64, 7.2, 62], h: 450, roll: 55, tag: 'helix' },
  { p: [38, 6.2, 56], h: 530, roll: 45, tag: 'helix' },
  { p: [34, 11.5, 28], h: 590, roll: 48, tag: 'helix' },
  { p: [52, 14.0, 16], h: 470, roll: -42, tag: 'helix' },
  { p: [78, 10.5, 36], h: 375, roll: -38, tag: 'helix' },
  { p: [84, 7.5, 72], h: 430, roll: 45, tag: 'helix' },
  { p: [68, 7.2, 104], h: 505, roll: 36, tag: 'brake' },
  { p: [48, 4.8, 126], h: 590, tag: 'brake' },
  { p: [30, 3.2, 135], h: 630, tag: 'platform' },
];

export const RIDE = {
  gauge: 1.1,
  liftSpeed: 4.7,
  feedSpeed: 5.4,
  stationSpeed: 2.8,
  brakeSpeed: 5.6,
  minSpeed: 6.5,
  cars: 4,
  carSpacing: 2.75,
  railOffset: 0.0,
};

export const dirFrom = (headingDeg, pitchDeg = 0) => {
  const h = deg(headingDeg), p = deg(pitchDeg);
  return new Vec3(Math.sin(h) * Math.cos(p), Math.sin(p), Math.cos(h) * Math.cos(p));
};

function hermite(p0, t0, p1, t1, length, step = 0.25) {
  const n = Math.max(4, Math.ceil(length / step));
  const out = [];
  const a = new Vec3(), b = new Vec3(), c = new Vec3(), d = new Vec3();
  for (let i = 0; i < n; i++) {
    const t = i / n, t2 = t * t, t3 = t2 * t;
    a.copy(p0).mulScalar(2 * t3 - 3 * t2 + 1);
    b.copy(t0).mulScalar((t3 - 2 * t2 + t) * length);
    c.copy(p1).mulScalar(-2 * t3 + 3 * t2);
    d.copy(t1).mulScalar((t3 - t2) * length);
    out.push(new Vec3(a.x + b.x + c.x + d.x, a.y + b.y + c.y + d.y, a.z + b.z + c.z + d.z));
  }
  return out;
}

function clothoidLoop(entry, dir, radius = 14.5, drift = 1.6, samples = 240) {
  const up = new Vec3(0, 1, 0);
  const fwd = dir.clone().normalize();
  const right = new Vec3().cross(fwd, up).normalize();
  const out = [];
  let s = 0;
  const ds = 0.28;
  const theta = [];
  const R = [];
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const shape = 1 - 0.36 * Math.sin(PI * u) ** 1.4;
    const r = radius * shape;
    R.push(r);
    if (i === 0) theta.push(0);
    else theta.push(theta[i - 1] + ds / ((R[i - 1] + r) * 0.5));
  }
  const scale = (PI * 2) / theta[samples];
  let x = 0, y = 0;
  for (let i = 0; i <= samples; i++) {
    const th = theta[i] * scale;
    if (i > 0) {
      const thPrev = theta[i - 1] * scale;
      const mid = (th + thPrev) * 0.5;
      const stepLen = ds * scale;
      x += Math.cos(mid) * stepLen;
      y += Math.sin(mid) * stepLen;
    }
    const u = i / samples;
    const lat = smoothstep(0.05, 0.95, u) * drift;
    const p = new Vec3(
      entry.x + fwd.x * x + up.x * y + right.x * lat,
      entry.y + fwd.y * x + up.y * y + right.y * lat,
      entry.z + fwd.z * x + up.z * y + right.z * lat,
    );
    out.push({ p, theta: th, tag: 'loop' });
    s += ds;
  }
  return { points: out, exit: out[out.length - 1].p.clone(), dir: fwd };
}

export function buildTrack(ds = 0.4) {
  const raw = [];
  const loopIndex = NODES.findIndex((n) => n.tag === 'loop');
  for (let i = 0; i < NODES.length; i++) {
    const cur = NODES[i];
    const nxt = NODES[(i + 1) % NODES.length];
    if (i === loopIndex) {
      const entry = new Vec3(...cur.p);
      const dir = dirFrom(cur.h, cur.pitch ?? 0);
      const loop = clothoidLoop(entry, dir, 14.2, 1.6, 210);
      for (const q of loop.points) raw.push({ p: q.p, roll: 0, tag: 'loop', loopTheta: q.theta });
      const seg = hermite(loop.exit, loop.dir, new Vec3(...nxt.p), dirFrom(nxt.h, nxt.pitch ?? 0), loop.exit.distanceTo(new Vec3(...nxt.p)), 0.35);
      for (const p of seg) raw.push({ p, roll: 0, tag: 'straight' });
      continue;
    }
    const p0 = new Vec3(...cur.p);
    const p1 = new Vec3(...nxt.p);
    const t0 = dirFrom(cur.h, cur.pitch ?? 0);
    const t1 = dirFrom(nxt.h, nxt.pitch ?? 0);
    const d = p0.distanceTo(p1);
    const pts = hermite(p0, t0, p1, t1, d, 0.35);
    for (let k = 0; k < pts.length; k++) {
      const u = k / pts.length;
      const roll = lerp(cur.roll ?? 0, nxt.roll ?? 0, u);
      raw.push({ p: pts[k], roll: deg(roll), tag: cur.tag });
    }
  }

  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + raw[i].p.distanceTo(raw[i - 1].p));
  const totalLen = cum[cum.length - 1] + raw[raw.length - 1].p.distanceTo(raw[0].p);
  const n = Math.max(100, Math.round(totalLen / ds));
  const step = totalLen / n;
  const pos = new Float32Array(n * 3);
  const tan = new Float32Array(n * 3);
  const up = new Float32Array(n * 3);
  const right = new Float32Array(n * 3);
  const tags = new Array(n);

  let j = 0;
  for (let i = 0; i < n; i++) {
    const s = i * step;
    while (j < cum.length - 1 && cum[j + 1] < s) j++;
    const jNext = (j + 1) % raw.length;
    const segLen = j < raw.length - 1 ? cum[j + 1] - cum[j] : totalLen - cum[j];
    const t = segLen > 1e-6 ? clamp((s - cum[j]) / segLen, 0, 1) : 0;
    const pA = raw[j].p, pB = raw[jNext].p;
    pos[i * 3] = lerp(pA.x, pB.x, t);
    pos[i * 3 + 1] = lerp(pA.y, pB.y, t);
    pos[i * 3 + 2] = lerp(pA.z, pB.z, t);
    tags[i] = raw[j].tag;
  }

  const pPrev = new Vec3(), pNext = new Vec3(), tVec = new Vec3(), uVec = new Vec3(), rVec = new Vec3(), worldUp = new Vec3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const ip = (i - 1 + n) % n, inx = (i + 1) % n;
    pPrev.set(pos[ip * 3], pos[ip * 3 + 1], pos[ip * 3 + 2]);
    pNext.set(pos[inx * 3], pos[inx * 3 + 1], pos[inx * 3 + 2]);
    tVec.sub2(pNext, pPrev).normalize();
    tan[i * 3] = tVec.x; tan[i * 3 + 1] = tVec.y; tan[i * 3 + 2] = tVec.z;

    rVec.cross(tVec, worldUp);
    if (rVec.lengthSq() < 1e-5) rVec.set(1, 0, 0);
    rVec.normalize();
    uVec.cross(rVec, tVec).normalize();
    right[i * 3] = rVec.x; right[i * 3 + 1] = rVec.y; right[i * 3 + 2] = rVec.z;
    up[i * 3] = uVec.x; up[i * 3 + 1] = uVec.y; up[i * 3 + 2] = uVec.z;
  }

  const sections = {};
  for (let i = 0; i < n; i++) {
    const tg = tags[i];
    const s = i * step;
    if (!sections[tg]) sections[tg] = [s, s];
    else sections[tg][1] = s;
  }

  function frame(s, out) {
    const wrapped = ((s % totalLen) + totalLen) % totalLen;
    const f = wrapped / step;
    const i0 = Math.floor(f) % n;
    const i1 = (i0 + 1) % n;
    const a = f - Math.floor(f);
    out.pos.set(
      lerp(pos[i0 * 3], pos[i1 * 3], a),
      lerp(pos[i0 * 3 + 1], pos[i1 * 3 + 1], a),
      lerp(pos[i0 * 3 + 2], pos[i1 * 3 + 2], a),
    );
    out.tan.set(
      lerp(tan[i0 * 3], tan[i1 * 3], a),
      lerp(tan[i0 * 3 + 1], tan[i1 * 3 + 1], a),
      lerp(tan[i0 * 3 + 2], tan[i1 * 3 + 2], a),
    ).normalize();
    out.up.set(
      lerp(up[i0 * 3], up[i1 * 3], a),
      lerp(up[i0 * 3 + 1], up[i1 * 3 + 1], a),
      lerp(up[i0 * 3 + 2], up[i1 * 3 + 2], a),
    ).normalize();
    out.right.set(
      lerp(right[i0 * 3], right[i1 * 3], a),
      lerp(right[i0 * 3 + 1], right[i1 * 3 + 1], a),
      lerp(right[i0 * 3 + 2], right[i1 * 3 + 2], a),
    ).normalize();
    return out;
  }

  function tagAt(s) {
    const wrapped = ((s % totalLen) + totalLen) % totalLen;
    const i = Math.floor(wrapped / step) % n;
    return tags[i];
  }

  return { n, step, length: totalLen, pos, tan, up, right, tags, sections, frame, tagAt };
}

export class CoasterTrackSpline extends Script {
  static scriptName = 'coasterTrackSpline';
  initialize() {
    this.track = buildTrack(0.4);
  }
  sampleFrame(s, out) {
    return this.track.frame(s, out);
  }
}
