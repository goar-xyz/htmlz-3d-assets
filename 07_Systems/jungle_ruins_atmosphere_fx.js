import { Script, Color, FOG_EXP2, TONEMAP_ACES } from 'playcanvas';

export class JungleRuinsAtmosphereFx extends Script {
  static scriptName = 'jungleRuinsAtmosphereFx';

  initialize() {
    const scene = this.app?.scene;
    if (!scene) return;
    scene.fog = FOG_EXP2;
    scene.fogColor = new Color(0.36, 0.45, 0.39);
    scene.fogDensity = 0.011;
    scene.ambientLight = new Color(0.18, 0.24, 0.16);
    scene.exposure = 1.1;
    scene.toneMapping = TONEMAP_ACES;
  }

  setHumidityFog(density = 0.011, color = [0.36, 0.45, 0.39]) {
    const scene = this.app?.scene;
    if (!scene) return;
    scene.fogDensity = density;
    scene.fogColor.set(color[0], color[1], color[2]);
  }
}
