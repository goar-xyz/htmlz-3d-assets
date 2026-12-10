import { Script } from 'playcanvas';

/**
 * Deterministic render seed utility for reproducible golden-hour cinematics.
 */
export class GlassBreakRenderSeed extends Script {
  static scriptName = 'glassBreakRenderSeed';

  seed = 42;

  createRng(seed = this.seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
}
