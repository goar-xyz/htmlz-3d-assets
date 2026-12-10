import { Script } from 'playcanvas';

/**
 * Sound bank holding pre-generated Web Audio buffers with pitch/gain variation.
 */
export class GlassBreakSoundBank extends Script {
  static scriptName = 'glassBreakSoundBank';

  _buffers = new Map();

  setBuffer(name, buffer) {
    this._buffers.set(name, buffer);
  }

  getBuffer(name) {
    return this._buffers.get(name) || null;
  }
}
