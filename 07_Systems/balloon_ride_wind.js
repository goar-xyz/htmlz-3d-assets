import { Script, Vec2 } from 'playcanvas';

const DEG = Math.PI / 180;

export const WIND_LAYERS = {
  low: { heading: 0, speed: 2.5, top: 150 },
  mid: { heading: -45 * DEG, speed: 4.0, top: 400 },
  high: { heading: -90 * DEG, speed: 6.0, top: Infinity },
};

export const WIND_BLEND = 40;
export const WIND_EDGE = [2200, 3000];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function noise1(x, seed) {
  const i = Math.floor(x);
  const f = x - i;
  const h = (n) => {
    const s = Math.sin((n + seed * 17.31) * 127.1) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}

export function layerWind(y) {
  const L = WIND_LAYERS;
  const b1 = smooth(L.low.top - WIND_BLEND, L.low.top + WIND_BLEND, y);
  const b2 = smooth(L.mid.top - WIND_BLEND, L.mid.top + WIND_BLEND, y);
  const heading = L.low.heading + (L.mid.heading - L.low.heading) * b1 + (L.high.heading - L.mid.heading) * b2;
  const speed = L.low.speed + (L.mid.speed - L.low.speed) * b1 + (L.high.speed - L.mid.speed) * b2;
  return { heading, speed };
}

export function windAt(x, y, z, t, out = new Vec2()) {
  const w = layerWind(y);
  const g1 = noise1(t / 27 + y * 0.002, 1) * 0.7 + noise1(t / 11, 2) * 0.3;
  const g2 = noise1(t / 33 + y * 0.003, 3);
  let heading = w.heading + g2 * 8 * DEG;
  const speed = w.speed * (1 + 0.1 * g1);
  const r = Math.hypot(x, z);
  const k = smooth(WIND_EDGE[0], WIND_EDGE[1], r);
  if (k > 0) {
    const home = Math.atan2(-z, -x);
    let d = home - heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    heading += d * k;
  }
  return out.set(Math.cos(heading) * speed, Math.sin(heading) * speed);
}

export function layerDrift(y, out = new Vec2()) {
  const w = layerWind(y);
  return out.set(Math.cos(w.heading) * w.speed, Math.sin(w.heading) * w.speed);
}

export class BalloonRideWind extends Script {
  static scriptName = 'balloonRideWind';

  initialize() {
    this.time = 0;
    this.currentWind = new Vec2();
  }

  sampleAt(x, y, z, out = new Vec2()) {
    return windAt(x, y, z, this.time, out);
  }

  update(dt) {
    this.time += dt;
    const pos = this.entity.getPosition();
    windAt(pos.x, pos.y, pos.z, this.time, this.currentWind);
    this.app.fire('balloon_ride:wind_updated', this.currentWind);
  }
}
