import { Script } from 'playcanvas';

/**
 * Top-level PlayCanvas scene entry script coordinating world, shooting, slow-mo, fracture, audio, and UI.
 */
export class GlassBreakMainEntry extends Script {
  static scriptName = 'glassBreakMainEntry';

  initialize() {
    const cam = this.app.root.findByName('Camera');
    const shooting = cam?.script?.glassBreakShootingSystem;
    if (typeof window !== 'undefined' && shooting) {
      this._onKey = (e) => {
        if (e.code === 'KeyR') {
          const bottles = this.app.root.findByTag ? this.app.root.findByTag('bottle') : [];
          for (const b of bottles) b.enabled = true;
          shooting.shots = 0;
          shooting.hits = 0;
        }
      };
      window.addEventListener('keydown', this._onKey);
    }
  }

  destroy() {
    if (typeof window !== 'undefined' && this._onKey) {
      window.removeEventListener('keydown', this._onKey);
    }
  }
}
