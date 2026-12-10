import { Script } from 'playcanvas';
import { CHUNK, roadX, roadYaw } from './summer_cycle_road.js';

export class SummerCycleChunks extends Script {
  static scriptName = 'summerCycleChunks';

  /** @attribute */
  chunkLength = CHUNK;
  /** @attribute */
  keepBehind = 2;
  /** @attribute */
  keepAhead = 4;

  initialize() {
    this.activeChunks = new Map();
    this._onCreateChunk = null;
    this._onDestroyChunk = null;
  }

  setHandlers(onCreate, onDestroy) {
    this._onCreateChunk = onCreate;
    this._onDestroyChunk = onDestroy;
  }

  updateWorld(playerZ) {
    const curK = Math.floor(-playerZ / this.chunkLength);
    const minK = curK - this.keepBehind;
    const maxK = curK + this.keepAhead;

    for (const [k, ent] of this.activeChunks.entries()) {
      if (k < minK || k > maxK) {
        if (this._onDestroyChunk) this._onDestroyChunk(k, ent);
        else ent.destroy();
        this.activeChunks.delete(k);
      }
    }

    for (let k = minK; k <= maxK; k++) {
      if (!this.activeChunks.has(k)) {
        const zCenter = -(k + 0.5) * this.chunkLength;
        const xCenter = roadX(zCenter);
        const yaw = roadYaw(zCenter);
        if (this._onCreateChunk) {
          const ent = this._onCreateChunk(k, xCenter, zCenter, yaw);
          if (ent) this.activeChunks.set(k, ent);
        }
      }
    }
  }
}
