import { Script, Entity, Vec3, math } from 'playcanvas';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const catmullRom = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

const FLIGHT_WAYPOINTS = [
  [70, 85, 170],
  [-110, 125, 40],
  [-215, 150, -120],
  [-40, 215, -330],
  [150, 110, -230],
  [230, 70, 20],
];

export class SkyIslandsBoidsFlocking extends Script {
  static scriptName = 'skyIslandsBoidsFlocking';

  birdCount = 48;
  minSpeed = 9;
  maxSpeed = 15;
  neighborRadiusSq = 400;
  separationRadiusSq = 16;
  birdTemplate = null;

  initialize() {
    this.time = 0;
    this.boids = [];
    this.islands = [
      { p: [0, 30, 0], R: 95, D: 115 },
      { p: [-235, 95, -120], R: 58, D: 80 },
      { p: [143, 6, -62], R: 66, D: 92 },
    ];
    this._tg = new Vec3();
    this._acc = new Vec3();
    this._diff = new Vec3();
    this._align = new Vec3();
    this._cohesion = new Vec3();
    this._prevVel = new Vec3();
    this._lookTarget = new Vec3();

    let rs = 17;
    const rng = () => {
      rs = (rs * 1664525 + 1013904223) >>> 0;
      return rs / 4294967296;
    };

    for (let i = 0; i < this.birdCount; i++) {
      let node;
      if (this.birdTemplate && typeof this.birdTemplate.resource?.instantiate === 'function') {
        node = this.birdTemplate.resource.instantiate();
      } else {
        node = new Entity(`SkyBird_${i}`);
      }
      this.entity.addChild(node);
      const leftWing = node.findByName?.('LeftWingPivot') || null;
      const rightWing = node.findByName?.('RightWingPivot') || null;
      this.boids.push({
        node,
        leftWing,
        rightWing,
        p: new Vec3(40 + rng() * 40, 90 + rng() * 20, 120 + rng() * 40),
        v: new Vec3(rng() - 0.5, 0, -1).mulScalar(11),
        phase: rng() * 6.28,
        bank: 0,
      });
    }

    this._onRegisterIslands = (list) => {
      if (Array.isArray(list)) this.islands = list;
    };
    this.app.on('sky_islands:register_islands', this._onRegisterIslands);
    this.on('destroy', () => {
      this.app.off('sky_islands:register_islands', this._onRegisterIslands);
    });
  }

  _evalClosedSpline(t, out) {
    const n = FLIGHT_WAYPOINTS.length;
    const scaled = (((t % 1) + 1) % 1) * n;
    const i1 = Math.floor(scaled);
    const u = scaled - i1;
    const p0 = FLIGHT_WAYPOINTS[(i1 - 1 + n) % n];
    const p1 = FLIGHT_WAYPOINTS[i1 % n];
    const p2 = FLIGHT_WAYPOINTS[(i1 + 1) % n];
    const p3 = FLIGHT_WAYPOINTS[(i1 + 2) % n];
    out.set(
      catmullRom(p0[0], p1[0], p2[0], p3[0], u),
      catmullRom(p0[1], p1[1], p2[1], p3[1], u),
      catmullRom(p0[2], p1[2], p2[2], p3[2], u)
    );
  }

  update(dt) {
    const step = Math.min(dt, 0.05);
    this.time += step;
    this._evalClosedSpline(this.time * 0.011, this._tg);

    for (let i = 0; i < this.boids.length; i++) {
      const b = this.boids[i];
      this._acc.sub2(this._tg, b.p).mulScalar(0.05);
      if (this._acc.length() > 3) this._acc.normalize().mulScalar(3);

      let neighbors = 0;
      this._align.set(0, 0, 0);
      this._cohesion.set(0, 0, 0);

      for (let j = 0; j < this.boids.length; j++) {
        if (i === j) continue;
        const o = this.boids[j];
        this._diff.sub2(b.p, o.p);
        const lSq = this._diff.lengthSq();
        if (lSq < this.neighborRadiusSq) {
          neighbors++;
          this._align.add(o.v);
          this._cohesion.add(o.p);
          if (lSq < this.separationRadiusSq) {
            const s = 5 / (lSq + 0.3);
            this._acc.x += this._diff.x * s;
            this._acc.y += this._diff.y * s;
            this._acc.z += this._diff.z * s;
          }
        }
      }

      if (neighbors > 0) {
        const inv = 1 / neighbors;
        this._align.mulScalar(inv).sub(b.v).mulScalar(0.5);
        this._cohesion.mulScalar(inv).sub(b.p).mulScalar(0.12);
        this._acc.add(this._align).add(this._cohesion);
      }

      for (const isl of this.islands) {
        this._diff.set(b.p.x - isl.p[0], (b.p.y - isl.p[1] + isl.D * 0.3) * 1.2, b.p.z - isl.p[2]);
        const l = this._diff.length();
        const r = isl.R * 1.15;
        if (l > 1e-4 && l < r) {
          const push = ((r - l) / l) * 1.2;
          this._acc.x += this._diff.x * push;
          this._acc.y += this._diff.y * push;
          this._acc.z += this._diff.z * push;
        }
      }

      this._acc.x += Math.sin(this.time * 0.7 + i) * 0.6;
      this._acc.y += Math.cos(this.time * 0.9 + i * 1.7) * 0.4 + (b.p.y < -10 ? 2 : 0);

      this._prevVel.copy(b.v);
      b.v.x += this._acc.x * step;
      b.v.y = clamp(b.v.y + this._acc.y * step, -4, 4);
      b.v.z += this._acc.z * step;
      const sp = clamp(b.v.length(), this.minSpeed, this.maxSpeed);
      b.v.normalize().mulScalar(sp);

      b.p.x += b.v.x * step;
      b.p.y += b.v.y * step;
      b.p.z += b.v.z * step;

      const flapAmp = clamp(0.75 + b.v.y * 0.2 + 0.3 * Math.sin(this.time * 0.3 + i * 2.1), 0.12, 1.15);
      b.phase += step * (7 + flapAmp * 5);
      const turn = (this._prevVel.x * b.v.z - this._prevVel.z * b.v.x) / (step * sp * sp + 1e-6);
      b.bank += (clamp(turn * 0.9, -1, 1) - b.bank) * Math.min(1, step * 3);

      b.node.setPosition(b.p);
      this._lookTarget.add2(b.p, b.v);
      b.node.lookAt(this._lookTarget, Vec3.UP);
      b.node.rotateLocal(0, 0, b.bank * math.RAD_TO_DEG);

      if (b.leftWing && b.rightWing) {
        const wingDeg = (Math.sin(b.phase) * 0.75 + 0.12) * flapAmp * math.RAD_TO_DEG;
        b.leftWing.setLocalEulerAngles(0, 0, -wingDeg);
        b.rightWing.setLocalEulerAngles(0, 0, wingDeg);
      }
    }
  }
}
