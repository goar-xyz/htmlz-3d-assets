import { Script } from 'playcanvas';

/**
 * Procedural glass shard mesh generator using deterministic radial/circumferential fracture cells.
 */
export class GlassBreakFractureWorker extends Script {
  static scriptName = 'glassBreakFractureWorker';

  generateShardPattern(impactY, impactTheta, count = 42, seed = 101) {
    let s = seed >>> 0;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const cells = [];
    for (let i = 0; i < count; i++) {
      const ringBias = Math.pow(rnd(), 1.4);
      const y = Math.max(0.01, Math.min(0.22, impactY + (rnd() - 0.5) * 0.22 * ringBias));
      const theta = impactTheta + (rnd() - 0.5) * Math.PI * 2 * ringBias;
      cells.push({
        id: i,
        y,
        theta,
        size: 0.008 + (1 - ringBias) * 0.014 + rnd() * 0.008,
      });
    }
    return cells;
  }
}
