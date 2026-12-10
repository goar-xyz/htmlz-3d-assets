import { Script } from 'playcanvas';

/**
 * Fracture configuration & shard descriptor definitions for glass bottle shattering.
 */
export class GlassBreakFractureTypes extends Script {
  static scriptName = 'glassBreakFractureTypes';

  radialSegments = 14;
  heightRings = 10;
  minShardArea = 1e-5;
  gravity = -9.81;
  restitution = 0.28;
  airDrag = 0.45;
  settleTime = 2.6;

  createShardSpec(id, pos, vel, angVel, mass) {
    return { id, pos, vel, angVel, mass, settled: false, age: 0 };
  }
}
