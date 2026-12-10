import { Script, RESOLUTION_AUTO, TONEMAP_ACES2 } from 'playcanvas';

/**
 * Core engine quality presets, dynamic resolution governor, and tone-mapping setup.
 */
export class RiverMorningEngine extends Script {
  static scriptName = 'riverMorningEngine';

  /** @attribute */
  qualityPreset = 'high';

  /** @attribute */
  targetFps = 60;

  /** @attribute */
  minPixelRatio = 0.65;

  /** @attribute */
  maxPixelRatio = 1.5;

  /** @attribute */
  exposure = 1.0;

  _currentScale = 1.0;
  _emaFrameMs = 16.67;
  _cooldown = 0;

  static PRESETS = {
    low: { shadowMapSize: 1024, maxPixelRatio: 1.0, shadowDistance: 45, drawDistance: 180 },
    medium: { shadowMapSize: 2048, maxPixelRatio: 1.25, shadowDistance: 65, drawDistance: 260 },
    high: { shadowMapSize: 2048, maxPixelRatio: 1.5, shadowDistance: 90, drawDistance: 360 },
  };

  initialize() {
    this.app.graphicsDevice.maxPixelRatio = this.maxPixelRatio;
    this.app.setCanvasResolution(RESOLUTION_AUTO);
    if (this.app.scene) {
      this.app.scene.toneMapping = TONEMAP_ACES2;
      this.app.scene.exposure = this.exposure;
    }
    this.applyQuality(this.qualityPreset);
    this.app.on('riverMorning:setQuality', this.applyQuality, this);
  }

  applyQuality(presetName) {
    const p = RiverMorningEngine.PRESETS[presetName] || RiverMorningEngine.PRESETS.high;
    this.qualityPreset = presetName;
    this.maxPixelRatio = p.maxPixelRatio;
    this._currentScale = Math.min(this._currentScale, this.maxPixelRatio);
    this.app.graphicsDevice.maxPixelRatio = this._currentScale;
    this.app.fire('riverMorning:qualityChanged', p);
  }

  update(dt) {
    if (dt <= 0 || dt > 0.25) return;
    const ms = dt * 1000;
    this._emaFrameMs = this._emaFrameMs * 0.92 + ms * 0.08;
    this._cooldown -= dt;
    if (this._cooldown > 0) return;

    const targetMs = 1000 / Math.max(24, this.targetFps);
    if (this._emaFrameMs > targetMs * 1.18 && this._currentScale > this.minPixelRatio) {
      this._currentScale = Math.max(this.minPixelRatio, this._currentScale - 0.1);
      this.app.graphicsDevice.maxPixelRatio = this._currentScale;
      this._cooldown = 1.5;
    } else if (this._emaFrameMs < targetMs * 0.85 && this._currentScale < this.maxPixelRatio) {
      this._currentScale = Math.min(this.maxPixelRatio, this._currentScale + 0.05);
      this.app.graphicsDevice.maxPixelRatio = this._currentScale;
      this._cooldown = 2.5;
    }
  }

  destroy() {
    this.app.off('riverMorning:setQuality', this.applyQuality, this);
  }
}
