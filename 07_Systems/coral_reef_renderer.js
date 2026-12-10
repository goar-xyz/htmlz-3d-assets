import { Script } from 'playcanvas';

/**
 * PlayCanvas graphics device pixel ratio & shadow configuration controller for Coral Reef.
 */
export class CoralReefRenderer extends Script {
  static scriptName = 'coralReefRenderer';

  /** @attribute */
  maxPixels = 2560 * 1440;

  initialize() {
    const device = this.app.graphicsDevice;
    if (!device || typeof window === 'undefined') return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const area = w * h * dpr * dpr;
    device.maxPixelRatio = area > this.maxPixels ? Math.sqrt(this.maxPixels / (w * h)) : dpr;
  }
}
