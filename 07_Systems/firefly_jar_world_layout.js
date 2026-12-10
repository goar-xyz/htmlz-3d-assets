import { Script, Vec3, math } from 'playcanvas';

export const EYE = 1.12;
export const FENCE = { minX: -46, maxX: 44, minZ: -27, maxZ: 40 };
export const GATE = { x: -22, z: FENCE.minZ, width: 3.2 };

export const OAK = new Vec3(-17, 0, -7);
export const HOUSE = new Vec3(-25, 0, -43);
export const HOUSE_YAW = 0.16;
export const START = new Vec3(4, 0, 6);
export const START_YAW = 1.22;

export function heightAt(x, z) {
  return (
    1.3 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) +
    0.55 * Math.sin(x * 0.063 + z * 0.041) +
    0.22 * Math.sin(z * 0.11 - x * 0.05 + 2.0)
  );
}

export function farHeight(x, z) {
  const r = Math.hypot(x, z);
  const k = math.smoothstep(150, 420, r);
  const a = Math.atan2(z, x);
  const ridge = 0.5 + 0.5 * Math.sin(a * 3.0 + 0.8) * Math.cos(a * 7.0);
  return heightAt(x, z) + k * (9 + 16 * ridge);
}

/**
 * Shared world layout coordinates and deterministic heightfield functions for Firefly Jar.
 */
export class FireflyJarWorldLayout extends Script {
  static scriptName = 'fireflyJarWorldLayout';

  initialize() {
    this.eyeHeight = EYE;
    this.fenceBounds = FENCE;
    this.gate = GATE;
    this.oakPos = OAK.clone();
    this.housePos = HOUSE.clone();
    this.houseYaw = HOUSE_YAW;
    this.startPos = START.clone();
    this.startYaw = START_YAW;
  }

  getHeight(x, z) {
    return heightAt(x, z);
  }

  getFarHeight(x, z) {
    return farHeight(x, z);
  }
}
