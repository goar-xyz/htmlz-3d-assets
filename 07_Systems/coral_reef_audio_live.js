import { Script } from 'playcanvas';

/**
 * Live audio lifecycle manager unlocking Web Audio on first user gesture and routing swimmer/fish events.
 */
export class CoralReefAudioLive extends Script {
  static scriptName = 'coralReefAudioLive';

  muted = false;
  _ctx = null;
  _soundscape = null;
  _swimmer = null;
  _waves = null;
  _camera = null;

  initialize() {
    try {
      this.muted = typeof localStorage !== 'undefined' && localStorage.getItem('coral_reef:muted') === '1';
    } catch {
      this.muted = false;
    }

    this._soundscape = this.entity.script?.coralReefSoundscape || null;
    this._camera = this.app.root.findByName('Camera') || null;
    this._swimmer = this._camera?.script?.coralReefSwimmer || null;
    this._waves = this.app.root.findByName('WaveSystem')?.script?.coralReefWaves || null;

    if (this._swimmer) {
      this._swimmer.on((type, data) => {
        if (type === 'gesture') this.start();
        if (!this._ctx || !this._soundscape || this.muted) return;
        const t = this._ctx.currentTime + 0.01;
        if (type === 'breach' || type === 'splashdown') {
          this._soundscape.triggerSplash(t, Math.min(1, (data.speed || 1) / 2.5));
        } else if (type === 'breath') {
          this._soundscape.triggerBreath(t);
        }
      });
    }

    if (typeof document !== 'undefined') {
      this._onVis = () => {
        if (!this._ctx) return;
        if (document.hidden) this._ctx.suspend?.();
        else if (!this.muted) this._ctx.resume?.();
      };
      document.addEventListener('visibilitychange', this._onVis);
    }
  }

  start() {
    if (this.muted || typeof window === 'undefined') return;
    if (this._ctx) {
      if (this._ctx.state === 'suspended') this._ctx.resume?.();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this._ctx = new AC();
    this._soundscape?.initAudio(this._ctx);
    this._ctx.resume?.();
  }

  toggle() {
    this.muted = !this.muted;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('coral_reef:muted', this.muted ? '1' : '0');
      }
    } catch {
      // ignore storage restrictions
    }
    if (!this.muted) this.start();
    this._soundscape?.setMuted(this.muted);
    return this.muted;
  }

  update() {
    if (!this._ctx || !this._soundscape || this.muted || !this._camera) return;
    const pos = this._camera.getPosition();
    const waveY = this._waves ? this._waves.waveHeight(pos.x, pos.z) : 0;
    const submerged = pos.y < waveY ? 1 : 0;
    this._soundscape.setState(this._ctx.currentTime, submerged, 0.5);
  }

  onDestroy() {
    if (typeof document !== 'undefined' && this._onVis) {
      document.removeEventListener('visibilitychange', this._onVis);
    }
  }
}
