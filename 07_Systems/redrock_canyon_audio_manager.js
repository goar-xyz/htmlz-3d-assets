import { Script } from 'playcanvas';

/**
 * Master Web Audio API coordinator for Redrock Canyon.
 * Unlocks AudioContext on user gesture, builds shared noise buffers, and
 * drives engine, wind ambience, surface scrub, impacts, and race cues.
 */
export class RedrockCanyonAudioManager extends Script {
  static scriptName = 'redrockCanyonAudioManager';

  /** @attribute */
  masterVolume = 0.5;

  /** @attribute */
  carEntityName = 'RallyCar';

  _ctx = null;
  _master = null;
  _noiseBuffer = null;
  _started = false;
  _car = null;
  _engine = null;
  _ambience = null;
  _surface = null;
  _impact = null;
  _feedback = null;
  _startTones = null;
  _finishTones = null;

  initialize() {
    this._car = this.app.root.findByName(this.carEntityName)?.script?.redrockCanyonCarPhysics || null;
    this._engine = this.entity.script?.redrockCanyonAudioEngineVoice || null;
    this._ambience = this.entity.script?.redrockCanyonAudioAmbience || null;
    this._surface = this.entity.script?.redrockCanyonAudioSurface || null;
    this._impact = this.entity.script?.redrockCanyonAudioImpact || null;
    this._feedback = this.entity.script?.redrockCanyonAudioFeedback || null;
    this._startTones = this.entity.script?.redrockCanyonAudioStartTones || null;
    this._finishTones = this.entity.script?.redrockCanyonAudioFinishTones || null;

    this._unlockHandler = () => this.unlock();
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this._unlockHandler, { once: true });
      window.addEventListener('keydown', this._unlockHandler, { once: true });
    }
  }

  unlock() {
    if (this._started || typeof AudioContext === 'undefined') return;
    this._started = true;
    this._ctx = new AudioContext();
    this._master = this._ctx.createGain();
    this._master.gain.value = this.masterVolume;
    this._master.connect(this._ctx.destination);

    // 2s white-noise buffer
    const len = this._ctx.sampleRate * 2;
    this._noiseBuffer = this._ctx.createBuffer(1, len, this._ctx.sampleRate);
    const data = this._noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this._engine?.startVoice?.(this._ctx, this._master);
    this._ambience?.startAmbience?.(this._ctx, this._master, this._noiseBuffer);
    this._surface?.startSurface?.(this._ctx, this._master, this._noiseBuffer);
    this._impact?.bindContext?.(this._ctx, this._master);
    this._feedback?.bindContext?.(this._ctx, this._master);
    this._startTones?.bindContext?.(this._ctx, this._master);
    this._finishTones?.bindContext?.(this._ctx, this._master);
  }

  setMuted(muted) {
    if (this._master && this._ctx) {
      this._master.gain.setTargetAtTime(muted ? 0 : this.masterVolume, this._ctx.currentTime, 0.04);
    }
  }

  update() {
    if (!this._started || !this._car) return;
    const input = this.app.root.findByName('GameManager')?.script?.redrockCanyonInputSystem;
    this._engine?.updateVoice?.(this._car.rpm, input?.throttle || 0, this._car.speed);
    this._ambience?.updateAmbience?.(this._car.speed, this._car.airborne);
    this._surface?.updateSurface?.(this._car.speed, this._car.slipIntensity, this._car.airborne);
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this._unlockHandler);
      window.removeEventListener('keydown', this._unlockHandler);
    }
    if (this._ctx) {
      this._ctx.close().catch(() => {});
      this._ctx = null;
    }
  }
}
