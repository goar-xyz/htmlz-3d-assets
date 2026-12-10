import { Script } from 'playcanvas';

export const AUDIO_SR = 44100;

export async function renderCinematicAudio(durationSec = 20) {
  const OfflineAC = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
  if (!OfflineAC) return null;
  const ctx = new OfflineAC(2, Math.floor(durationSec * AUDIO_SR), AUDIO_SR);
  const buffer = await ctx.startRendering();
  return { sampleRate: AUDIO_SR, duration: durationSec, buffer };
}

export class BalloonRideAudioRender extends Script {
  static scriptName = 'balloonRideAudioRender';

  async renderSequence(durationSec = 20) {
    return renderCinematicAudio(durationSec);
  }
}
