import { Script, Entity } from 'playcanvas';

/**
 * Root coordinator script that wires Tropical Island subsystems in PlayCanvas v2+.
 */
export class TropicalIslandMain extends Script {
  static scriptName = 'tropicalIslandMain';

  initialize() {
    const app = this.app;
    if (!app) return;

    const ensureEntity = (name, scriptName) => {
      let ent = app.root.findByName(name);
      if (!ent) {
        ent = new Entity(name);
        app.root.addChild(ent);
      }
      if (!ent.script) ent.addComponent('script');
      if (scriptName && !ent.script.has(scriptName)) {
        ent.script.create(scriptName);
      }
      return ent;
    };

    const inputEnt = ensureEntity('TropicalIsland_Input', 'tropicalIslandInput');
    const hfEnt = ensureEntity('TropicalIsland_Heightfield', 'tropicalIslandHeightfield');
    const colEnt = ensureEntity('TropicalIsland_Colliders', 'tropicalIslandColliders');
    const todEnt = ensureEntity('TropicalIsland_TimeOfDay', 'tropicalIslandTimeOfDay');
    const wxEnt = ensureEntity('TropicalIsland_Weather', 'tropicalIslandWeather');
    const atmoEnt = ensureEntity('TropicalIsland_Atmosphere', 'tropicalIslandAtmosphere');
    const oceanEnt = ensureEntity('TropicalIsland_OceanSim', 'tropicalIslandOceanSim');
    const riverEnt = ensureEntity('TropicalIsland_River', 'tropicalIslandRiver');
    const audioEnt = ensureEntity('TropicalIsland_Audio', 'tropicalIslandAudio');
    const playerEnt = ensureEntity('TropicalIsland_Player', 'tropicalIslandPlayerController');
    const camEnt = ensureEntity('TropicalIsland_Camera', 'tropicalIslandCameraRig');
    const hudEnt = ensureEntity('TropicalIsland_Hud', 'tropicalIslandHud');

    if (atmoEnt.script?.tropicalIslandAtmosphere) {
      atmoEnt.script.tropicalIslandAtmosphere.timeOfDayEntity = todEnt;
      atmoEnt.script.tropicalIslandAtmosphere.weatherEntity = wxEnt;
    }
    if (playerEnt.script?.tropicalIslandPlayerController) {
      playerEnt.script.tropicalIslandPlayerController.inputEntity = inputEnt;
      playerEnt.script.tropicalIslandPlayerController.cameraEntity = camEnt;
      playerEnt.script.tropicalIslandPlayerController.heightfield = hfEnt.script?.tropicalIslandHeightfield;
      playerEnt.script.tropicalIslandPlayerController.colliders = colEnt.script?.tropicalIslandColliders;
    }
    if (camEnt.script?.tropicalIslandCameraRig) {
      camEnt.script.tropicalIslandCameraRig.targetEntity = playerEnt;
      camEnt.script.tropicalIslandCameraRig.inputEntity = inputEnt;
      camEnt.script.tropicalIslandCameraRig.heightfield = hfEnt.script?.tropicalIslandHeightfield;
    }
    if (hudEnt.script?.tropicalIslandHud) {
      hudEnt.script.tropicalIslandHud.timeOfDayEntity = todEnt;
      hudEnt.script.tropicalIslandHud.weatherEntity = wxEnt;
    }
    void oceanEnt;
    void riverEnt;
    void audioEnt;
  }
}
