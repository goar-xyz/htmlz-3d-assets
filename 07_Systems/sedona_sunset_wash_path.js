import { Script, Vec3 } from 'playcanvas';

const CTRL = [
  [0, 20], [0.5, 8], [3.5, -16], [1.0, -44], [-5.0, -70], [-9.0, -96],
  [-5.5, -122], [1.5, -146], [6.5, -172], [5.0, -200], [-1.0, -226],
  [-4.0, -252], [-2.0, -280], [0.0, -320],
];

const Z0 = 40;
const Z1 = -340;
const DZ = 0.25;
const NZ = Math.round((Z0 - Z1) / DZ) + 1;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

function sampleSpline(pts, u) {
  const n = pts.length - 1;
  const f = Math.max(0, Math.min(n, u * n));
  const i = Math.min(n - 1, Math.floor(f));
  const t = f - i;
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[Math.min(n, i + 1)];
  const p3 = pts[Math.min(n, i + 2)];
  return new Vec3(
    catmullRom(p0.x, p1.x, p2.x, p3.x, t),
    0,
    catmullRom(p0.z, p1.z, p2.z, p3.z, t)
  );
}

export class WashPath {
  constructor() {
    const pts = CTRL.map(([x, z]) => new Vec3(x, 0, z));
    const dense = 12000;
    const cumLen = new Float64Array(dense + 1);
    const rawPts = new Array(dense + 1);
    rawPts[0] = sampleSpline(pts, 0);
    for (let i = 1; i <= dense; i++) {
      rawPts[i] = sampleSpline(pts, i / dense);
      cumLen[i] = cumLen[i - 1] + rawPts[i].distance(rawPts[i - 1]);
    }
    const total = cumLen[dense];

    const N = 6000;
    this.ds = total / N;
    this.px = new Float32Array(N + 1);
    this.pz = new Float32Array(N + 1);
    this.N = N;

    let k = 0;
    for (let i = 0; i <= N; i++) {
      const target = i * this.ds;
      while (k < dense - 1 && cumLen[k + 1] < target) k++;
      const span = Math.max(1e-9, cumLen[k + 1] - cumLen[k]);
      const alpha = Math.max(0, Math.min(1, (target - cumLen[k]) / span));
      this.px[i] = rawPts[k].x + (rawPts[k + 1].x - rawPts[k].x) * alpha;
      this.pz[i] = rawPts[k].z + (rawPts[k + 1].z - rawPts[k].z) * alpha;
    }

    let sZero = 0;
    for (let i = 0; i <= N; i++) {
      if (this.pz[i] > 8) sZero = i * this.ds;
    }
    this.sZero = sZero;
    this.length = total - sZero;

    this.lx = new Float32Array(NZ);
    this.ls = new Float32Array(NZ);
    this.lt = new Float32Array(NZ);
    this.lk = new Float32Array(NZ);

    let j = 0;
    for (let i = 0; i < NZ; i++) {
      const z = Z0 - i * DZ;
      while (j < N - 1 && this.pz[j + 1] > z) j++;
      const dz = this.pz[j] - this.pz[j + 1];
      const f = dz > 1e-6 ? Math.max(0, Math.min(1, (this.pz[j] - z) / dz)) : 0;
      const x = this.px[j] + (this.px[j + 1] - this.px[j]) * f;
      const s = (j + f) * this.ds - sZero;

      const j0 = Math.max(0, j - 4);
      const j1 = Math.min(N, j + 4);
      const tx = this.px[j1] - this.px[j0];
      const tz = this.pz[j1] - this.pz[j0];
      const ang = Math.atan2(tx, -tz);

      const j2 = Math.max(0, j - 16);
      const j3 = Math.min(N, j + 16);
      const a0 = Math.atan2(this.px[Math.min(N, j2 + 4)] - this.px[j2], -(this.pz[Math.min(N, j2 + 4)] - this.pz[j2]));
      const a1 = Math.atan2(this.px[j3] - this.px[Math.max(0, j3 - 4)], -(this.pz[j3] - this.pz[Math.max(0, j3 - 4)]));
      const curv = (a1 - a0) / Math.max(1e-4, (j3 - j2) * this.ds);

      this.lx[i] = x;
      this.ls[i] = s;
      this.lt[i] = ang;
      this.lk[i] = curv;
    }
  }

  atZ(z, out = {}) {
    const f = Math.max(0, Math.min(NZ - 1.001, (Z0 - z) / DZ));
    const i = Math.floor(f);
    const t = f - i;
    out.x = this.lx[i] + (this.lx[i + 1] - this.lx[i]) * t;
    out.s = this.ls[i] + (this.ls[i + 1] - this.ls[i]) * t;
    out.ang = this.lt[i] + (this.lt[i + 1] - this.lt[i]) * t;
    out.k = this.lk[i] + (this.lk[i + 1] - this.lk[i]) * t;
    return out;
  }

  posAt(s) {
    const idx = Math.max(0, Math.min(this.N - 1, (s + this.sZero) / this.ds));
    const i = Math.floor(idx);
    const t = idx - i;
    const x = this.px[i] + (this.px[i + 1] - this.px[i]) * t;
    const z = this.pz[i] + (this.pz[i + 1] - this.pz[i]) * t;
    const i0 = Math.max(0, i - 4);
    const i1 = Math.min(this.N, i + 4);
    const yaw = Math.atan2(-(this.px[i1] - this.px[i0]), -(this.pz[i1] - this.pz[i0]));
    return { x, z, yaw };
  }
}

export class SedonaSunsetWashPathScript extends Script {
  static scriptName = 'sedonaSunsetWashPath';
  initialize() {
    this.washPath = new WashPath();
  }
}
