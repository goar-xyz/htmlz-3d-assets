import { Script } from 'playcanvas';
import { PHONE } from './balloon_ride_tier.js';

export class BalloonRideControls extends Script {
  static scriptName = 'balloonRideControls';

  initialize() {
    this.burner = false;
    this.vent = false;
    this.hintVisible = false;
    this.hintEl = null;

    this._onKeyDown = (e) => this._handleKey(e, true);
    this._onKeyUp = (e) => this._handleKey(e, false);
    this._onBlur = () => {
      this.burner = false;
      this.vent = false;
      this._emit();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);

      if (typeof document !== 'undefined' && document.body) {
        const touch = PHONE || window.matchMedia?.('(pointer: coarse)')?.matches;
        const hint = document.createElement('div');
        hint.style.cssText =
          `position:fixed;left:16px;bottom:${touch ? 118 : 14}px;display:none;pointer-events:none;` +
          'font:italic 13px/1.65 Georgia,serif;color:rgba(255,250,240,.92);' +
          'background:rgba(40,28,22,.22);padding:7px 12px 8px;border-radius:10px;white-space:pre';
        hint.textContent =
          'space  burner   ·   S  vent\nV  view   ·   T  time of day\nC  cinematic   ·   M  sound\ndrag  look   ·   wheel  zoom';
        document.body.appendChild(hint);
        this.hintEl = hint;
      }
    }
  }

  _handleKey(e, down) {
    this.app.fire('balloon_ride:first_interaction');
    if (e.code === 'Space') {
      e.preventDefault();
      this.burner = down;
      this._emit();
    } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
      this.vent = down;
      this._emit();
    } else if (down && !e.repeat) {
      if (e.code === 'KeyV') this.app.fire('balloon_ride:toggle_view');
      else if (e.code === 'KeyT') this.app.fire('balloon_ride:next_time_of_day');
      else if (e.code === 'KeyC') this.app.fire('balloon_ride:toggle_cinematic');
      else if (e.code === 'KeyM') this.app.fire('balloon_ride:toggle_mute');
      else if (e.code === 'KeyH') this.toggleHint();
    }
  }

  _emit() {
    this.app.fire('balloon_ride:controls', { burner: this.burner, vent: this.vent });
  }

  toggleHint() {
    this.hintVisible = !this.hintVisible;
    if (this.hintEl) this.hintEl.style.display = this.hintVisible ? 'block' : 'none';
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onBlur);
    }
    if (this.hintEl?.parentNode) this.hintEl.parentNode.removeChild(this.hintEl);
  }
}
