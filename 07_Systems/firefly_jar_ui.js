import { Script } from 'playcanvas';

/**
 * DOM HUD, title, pause, hint, and ending screen controller for Firefly Jar.
 */
export class FireflyJarUi extends Script {
  static scriptName = 'fireflyJarUi';

  el = {};
  _hintTimer = 0;
  _hintUntil = 0;

  initialize() {
    if (typeof document === 'undefined') return;
    const $ = (id) => document.getElementById(id);
    this.el = {
      title: $('title'),
      begin: $('begin'),
      pause: $('pause'),
      resume: $('resume'),
      end: $('end'),
      again: $('again'),
      share: $('share'),
      hud: $('hud'),
      count: $('count'),
      hint: $('hint'),
      mute: $('mute'),
      reticle: $('reticle'),
    };
  }

  ready() {
    if (!this.el.begin) return;
    this.el.begin.disabled = false;
    this.el.begin.textContent = 'step into the meadow';
  }

  showTitle(on) {
    this.el.title?.classList.toggle('show', !!on);
  }

  playing(on) {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('playing', !!on);
    }
  }

  pause(on) {
    this.el.pause?.classList.toggle('show', !!on);
  }

  end(on) {
    this.el.end?.classList.toggle('show', !!on);
  }

  setCount(n, pop = true) {
    if (this.el.count) this.el.count.textContent = String(n);
    if (this.el.hud) {
      this.el.hud.classList.toggle('some', n >= 1);
      this.el.hud.classList.toggle('more', n >= 7);
      this.el.hud.classList.toggle('lots', n >= 14);
      if (pop) {
        this.el.hud.classList.remove('pop');
        void this.el.hud.offsetWidth;
        this.el.hud.classList.add('pop');
      }
    }
  }

  hint(text, seconds = 4.5, priority = false) {
    if (!this.el.hint) return false;
    const now = performance.now();
    if (!priority && now < this._hintUntil - 600) return false;
    this.el.hint.textContent = text;
    this.el.hint.classList.add('show');
    clearTimeout(this._hintTimer);
    this._hintUntil = now + seconds * 1000;
    this._hintTimer = setTimeout(() => {
      this.el.hint?.classList.remove('show');
    }, seconds * 1000);
    return true;
  }
}
