import { Script } from 'playcanvas';

/**
 * Offline soundtrack stem renderer using Browser OfflineAudioContext.
 */
export class GlassBreakSoundtrackRenderer extends Script {
  static scriptName = 'glassBreakSoundtrackRenderer';

  async renderAmbientPad(durationSec = 4.0, sampleRate = 44100) {
    if (typeof OfflineAudioContext === 'undefined') return null;
    const ctx = new OfflineAudioContext(2, Math.floor(durationSec * sampleRate), sampleRate);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 110;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, 0);
    gain.gain.linearRampToValueAtTime(0.08, durationSec * 0.5);
    gain.gain.linearRampToValueAtTime(0.001, durationSec);
    osc.connect(gain).connect(ctx.destination);
    osc.start(0);
    osc.stop(durationSec);
    return ctx.startRendering();
  }
}
