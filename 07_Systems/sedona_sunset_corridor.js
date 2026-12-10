import { Script } from 'playcanvas';

export const BAND = 1.6;
const S0 = -12;
const S1 = 330;
const DS = 1.0;
const NS = Math.round((S1 - S0) / DS) + 1;
const WALL_RISE = 4.5;
const CLEARANCE = 1.1;

export function buildCorridor(path, terrain) {
  const limL = new Float32Array(NS);
  const limR = new Float32Array(NS);

  for (let i = 0; i < NS; i++) {
    const s = S0 + i * DS;
    const p = path.posAt(Math.max(0, s));
    const f = terrain && typeof terrain.frame === 'function' ? terrain.frame(s) : { ws: 12 };
    const baseW = (f.ws || 12) + 1.5;

    let wallL = baseW;
    let wallR = baseW;
    if (terrain && typeof terrain.heightAt === 'function') {
      const floorY = terrain.heightAt(p.x, p.z);
      for (let u = 2; u <= 45; u += 0.5) {
        if (terrain.heightAt(p.x - u, p.z) - floorY >= WALL_RISE) {
          wallL = Math.min(wallL, Math.max(2.5, u - CLEARANCE));
          break;
        }
      }
      for (let u = 2; u <= 45; u += 0.5) {
        if (terrain.heightAt(p.x + u, p.z) - floorY >= WALL_RISE) {
          wallR = Math.min(wallR, Math.max(2.5, u - CLEARANCE));
          break;
        }
      }
    }
    limL[i] = wallL;
    limR[i] = wallR;
  }

  return { S0, S1, DS, NS, limL, limR, path };
}

export function corridorAt(corridor, s) {
  const f = Math.max(0, Math.min(corridor.NS - 1.001, (s - corridor.S0) / corridor.DS));
  const i = Math.floor(f);
  const t = f - i;
  return {
    left: corridor.limL[i] + (corridor.limL[i + 1] - corridor.limL[i]) * t,
    right: corridor.limR[i] + (corridor.limR[i + 1] - corridor.limR[i]) * t,
  };
}

export function confine(corridor, player, dt) {
  if (!corridor || !corridor.path) return;
  const q = corridor.path.atZ(player.z);
  const u = player.x - q.x;
  const { left, right } = corridorAt(corridor, q.s);

  if (u > right - BAND) {
    const excess = Math.max(0, Math.min(1, (u - (right - BAND)) / BAND));
    if (player.vx > 0) player.vx *= 1 - excess;
    if (u > right) player.x = q.x + right;
  } else if (u < -(left - BAND)) {
    const excess = Math.max(0, Math.min(1, (-u - (left - BAND)) / BAND));
    if (player.vx < 0) player.vx *= 1 - excess;
    if (u < -left) player.x = q.x - left;
  }

  if (q.s < -6 && player.vz > 0) player.vz = 0;
  if (q.s > 318 && player.vz < 0) player.vz = 0;
}

export class SedonaSunsetCorridorScript extends Script {
  static scriptName = 'sedonaSunsetCorridor';
  initialize() {
    this.corridor = null;
  }
  configure(path, terrain) {
    this.corridor = buildCorridor(path, terrain);
    return this.corridor;
  }
  confinePlayer(player, dt) {
    if (this.corridor) confine(this.corridor, player, dt);
  }
}
