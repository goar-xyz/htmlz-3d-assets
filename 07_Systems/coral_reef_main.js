import { Script, Entity } from 'playcanvas';

/**
 * Top-level Coral Reef PlayCanvas scene orchestrator.
 * Ensures core system entities (Config, Layout, Waves, Optics, Audio, Particles, HUD) exist
 * and wires the camera & turtle simulation hierarchy.
 */
export class CoralReefMain extends Script {
  static scriptName = 'coralReefMain';

  initialize() {
    const ensureEntity = (name, scriptName) => {
      let ent = this.app.root.findByName(name);
      if (!ent) {
        ent = new Entity(name);
        this.app.root.addChild(ent);
      }
      if (scriptName && !ent.script) {
        ent.addComponent('script');
      }
      if (scriptName && ent.script && !ent.script.has(scriptName)) {
        ent.script.create(scriptName);
      }
      return ent;
    };

    ensureEntity('ConfigSystem', 'coralReefConfig');
    ensureEntity('RendererSystem', 'coralReefRenderer');
    ensureEntity('LayoutSystem', 'coralReefLayout');
    ensureEntity('WaveSystem', 'coralReefWaves');
    ensureEntity('OpticsSystem', 'coralReefOptics');
    ensureEntity('ParticleSystem', 'coralReefParticles');

    const audio = ensureEntity('AudioSystem', 'coralReefSoundscape');
    if (audio.script && !audio.script.has('coralReefAudioLive')) {
      audio.script.create('coralReefAudioLive');
    }

    ensureEntity('HudSystem', 'coralReefHud');

    const cam = this.app.root.findByName('Camera');
    if (cam) {
      if (!cam.script) cam.addComponent('script');
      for (const s of ['coralReefCameras', 'coralReefCameraHook', 'coralReefPost', 'coralReefSwimmer', 'coralReefBreach']) {
        if (!cam.script.has(s)) cam.script.create(s);
      }
    }
  }
}
