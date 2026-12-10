import { Script, Vec3 } from 'playcanvas';

export function createFountainSimulation(count = 600) {
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const central = i < count * 0.4 ? -1 : Math.floor(Math.random() * 8);
    seeds[i * 4] = Math.random();
    seeds[i * 4 + 1] = central;
    seeds[i * 4 + 2] = Math.random() * 2 - 1;
    seeds[i * 4 + 3] = Math.random() * 2 - 1;
  }
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);

  function step(time) {
    for (let i = 0; i < count; i++) {
      const s0 = seeds[i * 4], s1 = seeds[i * 4 + 1], s2 = seeds[i * 4 + 2], s3 = seeds[i * 4 + 3];
      const central = s1 < 0;
      const ang = s1 * ((Math.PI * 2) / 8);
      const life = (time * 0.55 + s0) % 1;
      const tt = life * 1.82;
      const up = central ? 10.4 : 5.6;
      const outward = central ? 0 : 1.9;
      const spreadScale = central ? 0.55 : 0.22;
      const baseX = central ? 0 : Math.cos(ang) * 3.6;
      const baseZ = central ? 0 : Math.sin(ang) * 3.6;
      const driftX = central ? 0 : -Math.cos(ang) * outward * tt;
      const driftZ = central ? 0 : -Math.sin(ang) * outward * tt;
      const h = Math.max(0, up * tt - tt * tt * 4.9 * 1.15);

      positions[i * 3] = baseX + driftX + s2 * spreadScale * tt;
      positions[i * 3 + 1] = h;
      positions[i * 3 + 2] = baseZ + driftZ + s3 * spreadScale * tt;
      scales[i] = 0.6 + life * 1.1;
    }
    return { positions, scales, count };
  }

  return { step, count };
}

export class CoasterParticlesFountain extends Script {
  static scriptName = 'coasterParticlesFountain';
  static attributes = {
    dropletCount: { type: 'number', default: 600 },
  };
  initialize() {
    this.elapsed = 0;
    this.sim = createFountainSimulation(this.dropletCount ?? 600);
    this.origin = new Vec3();
  }
  update(dt) {
    this.elapsed += dt;
    this.lastFrame = this.sim.step(this.elapsed);
  }
}
