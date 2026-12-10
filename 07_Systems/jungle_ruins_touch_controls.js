import { Script } from 'playcanvas';

export class JungleRuinsTouchControls extends Script {
  static scriptName = 'jungleRuinsTouchControls';

  initialize() {
    this.move = { x: 0, y: 0 };
    this.look = { dx: 0, dy: 0 };
    this._moveId = null;
    this._lookId = null;
    this._moveOrigin = { x: 0, y: 0 };
    this._lookPrev = { x: 0, y: 0 };

    const el = this.app?.graphicsDevice?.canvas || globalThis.document?.body;
    if (!el || !el.addEventListener) return;

    this._onStart = (e) => {
      const w = globalThis.innerWidth || 800;
      for (const t of e.changedTouches) {
        if (t.clientX < w * 0.45 && this._moveId === null) {
          this._moveId = t.identifier;
          this._moveOrigin = { x: t.clientX, y: t.clientY };
        } else if (this._lookId === null) {
          this._lookId = t.identifier;
          this._lookPrev = { x: t.clientX, y: t.clientY };
        }
      }
    };
    this._onMove = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._moveId) {
          const maxR = 48;
          this.move.x = Math.max(-1, Math.min(1, (t.clientX - this._moveOrigin.x) / maxR));
          this.move.y = Math.max(-1, Math.min(1, (t.clientY - this._moveOrigin.y) / maxR));
        } else if (t.identifier === this._lookId) {
          this.look.dx += t.clientX - this._lookPrev.x;
          this.look.dy += t.clientY - this._lookPrev.y;
          this._lookPrev = { x: t.clientX, y: t.clientY };
        }
      }
    };
    this._onEnd = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._moveId) {
          this._moveId = null;
          this.move.x = 0; this.move.y = 0;
        } else if (t.identifier === this._lookId) {
          this._lookId = null;
        }
      }
    };

    el.addEventListener('touchstart', this._onStart, { passive: true });
    el.addEventListener('touchmove', this._onMove, { passive: true });
    el.addEventListener('touchend', this._onEnd, { passive: true });
    el.addEventListener('touchcancel', this._onEnd, { passive: true });

    this.on('destroy', () => {
      el.removeEventListener('touchstart', this._onStart);
      el.removeEventListener('touchmove', this._onMove);
      el.removeEventListener('touchend', this._onEnd);
      el.removeEventListener('touchcancel', this._onEnd);
    });
  }

  update() {
    const ctrl = this.entity.script?.jungleRuinsPlayerController;
    if (!ctrl) return;
    ctrl.touchMove.x = this.move.x;
    ctrl.touchMove.y = this.move.y;
    ctrl.touchLook.dx += this.look.dx;
    ctrl.touchLook.dy += this.look.dy;
    this.look.dx = 0;
    this.look.dy = 0;
  }
}
