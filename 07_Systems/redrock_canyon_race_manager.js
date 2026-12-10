import { Script } from 'playcanvas';

/**
 * Race state machine (title -> countdown -> racing -> finished -> paused)
 * tracking player position, split times, and rival standings for PlayCanvas v2+.
 */
export class RedrockCanyonRaceManager extends Script {
  static scriptName = 'redrockCanyonRaceManager';

  /** @attribute */
  trackEntityName = 'TrackSpline';

  /** @attribute */
  playerEntityName = 'RallyCar';

  state = 'title'; // 'title' | 'countdown' | 'racing' | 'paused' | 'finished'
  countdownTimer = 3.0;
  raceTime = 0;
  place = 1;
  totalRacers = 1;
  progress = 0;
  bestTime = null;

  _track = null;
  _player = null;
  _rivals = [];
  _lastCountInt = 4;

  initialize() {
    this._track = this.app.root.findByName(this.trackEntityName)?.script?.redrockCanyonTrackSpline || null;
    this._player = this.app.root.findByName(this.playerEntityName)?.script?.redrockCanyonCarPhysics || null;
    this._rivals = this.app.root.findComponents('script')
      .map((s) => s.redrockCanyonAiDriver)
      .filter(Boolean);
    this.totalRacers = 1 + this._rivals.length;
  }

  startCountdown() {
    this.state = 'countdown';
    this.countdownTimer = 3.0;
    this._lastCountInt = 4;
    this.raceTime = 0;
    this._player?.resetCar?.(18, 0);
  }

  togglePause() {
    if (this.state === 'racing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'racing';
  }

  update(dt) {
    const audio = this.app.root.findByName('AudioManager')?.script?.redrockCanyonAudioManager;
    const input = this.entity.script?.redrockCanyonInputSystem;

    if (input?.pausePressed && (this.state === 'racing' || this.state === 'paused')) {
      this.togglePause();
    }

    if (this.state === 'countdown') {
      this.countdownTimer -= dt;
      const c = Math.ceil(this.countdownTimer);
      if (c < this._lastCountInt && c >= 1) {
        this._lastCountInt = c;
        audio?._startTones?.playStep?.(false);
      }
      if (this.countdownTimer <= 0 || input?.skipPressed) {
        this.state = 'racing';
        audio?._startTones?.playStep?.(true);
      }
      return;
    }

    if (this.state !== 'racing' || !this._player || !this._track) return;

    this.raceTime += dt;
    this.progress = Math.min(1, Math.max(0, this._player.s / Math.max(1, this._track.finishS)));

    let aheadCount = 0;
    for (const r of this._rivals) {
      if (r._car && r._car.s > this._player.s) aheadCount++;
    }
    this.place = 1 + aheadCount;

    if (this._player.s >= this._track.finishS) {
      this.state = 'finished';
      if (this.bestTime === null || this.raceTime < this.bestTime) {
        this.bestTime = this.raceTime;
      }
      audio?._finishTones?.playFinish?.(this.place);
    }
  }
}
