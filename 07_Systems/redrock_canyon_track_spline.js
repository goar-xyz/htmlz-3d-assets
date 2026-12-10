import { Script, Vec3, math } from 'playcanvas';

const STEP = 3;
const FINISH_BACK_M = 34;
const GATE_BACK_M = 12;

/**
 * Procedural canyon downhill spline & road-frame sampler for PlayCanvas.
 * Generates the seeded downhill centerline and exposes sampleAt(s) for
 * physics, AI, camera, and race progress.
 */
export class RedrockCanyonTrackSpline extends Script {
  static scriptName = 'redrockCanyonTrackSpline';

  /** @attribute */
  seed = 1;

  /** @attribute */
  totalLength = 5400;

  /** @attribute */
  roadHalfWidth = 6.2;

  points = [];
  frames = [];
  length = 0;
  finishS = 0;
  gateS = 0;
  ramps = [];

  initialize() {
    this.build(this.seed);
  }

  _rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  build(seed = 1) {
    const r = this._rng(seed);
    const count = Math.floor(this.totalLength / STEP) + 1;
    this.points = [];
    this.frames = [];

    let x = 0;
    let y = 480;
    let z = 0;
    let heading = 0;
    let curvature = 0;

    const p1 = r() * 6.28;
    const p2 = r() * 6.28;
    const p3 = r() * 6.28;

    for (let i = 0; i < count; i++) {
      const s = i * STEP;
      const t = s / this.totalLength;
      const targetCurv =
        Math.sin(s * 0.0042 + p1) * 0.0045 +
        Math.sin(s * 0.0115 + p2) * 0.0065 +
        Math.cos(s * 0.023 + p3) * 0.0040;
      const straightFade = t > 0.94 ? 1 - (t - 0.94) / 0.06 : 1;
      curvature = math.lerp(curvature, targetCurv * straightFade, 0.15);
      heading += curvature * STEP;

      const grade = -0.09 - 0.025 * Math.sin(s * 0.006 + p2);
      const dx = Math.sin(heading) * STEP;
      const dz = -Math.cos(heading) * STEP;
      const dy = grade * STEP * (t > 0.96 ? 0.2 : 1.0);

      this.points.push(new Vec3(x, y, z));
      x += dx;
      y += dy;
      z += dz;
    }

    for (let i = 0; i < count; i++) {
      const prev = this.points[Math.max(0, i - 1)];
      const next = this.points[Math.min(count - 1, i + 1)];
      const tangent = new Vec3().sub2(next, prev).normalize();
      const up = new Vec3(0, 1, 0);
      const right = new Vec3().cross(tangent, up).normalize();
      const frameUp = new Vec3().cross(right, tangent).normalize();
      this.frames.push({ s: i * STEP, pos: this.points[i], tangent, right, up: frameUp });
    }

    this.length = (count - 1) * STEP;
    this.finishS = this.length - FINISH_BACK_M - 120;
    this.gateS = this.finishS + GATE_BACK_M;
  }

  sampleAt(s) {
    if (!this.frames.length) return null;
    const clamped = math.clamp(s, 0, this.length);
    const fIdx = clamped / STEP;
    const i0 = Math.min(this.frames.length - 2, Math.floor(fIdx));
    const i1 = i0 + 1;
    const alpha = fIdx - i0;
    const a = this.frames[i0];
    const b = this.frames[i1];

    return {
      s: clamped,
      pos: new Vec3().lerp(a.pos, b.pos, alpha),
      tangent: new Vec3().lerp(a.tangent, b.tangent, alpha).normalize(),
      right: new Vec3().lerp(a.right, b.right, alpha).normalize(),
      up: new Vec3().lerp(a.up, b.up, alpha).normalize(),
      halfWidth: this.roadHalfWidth,
    };
  }

  surfaceHeight(s, lateral = 0) {
    const sample = this.sampleAt(s);
    if (!sample) return 0;
    const absLat = Math.abs(lateral);
    const edge = sample.halfWidth;
    if (absLat <= edge) return sample.pos.y;
    const over = absLat - edge;
    return sample.pos.y + Math.min(1.6, over * 0.45);
  }
}
