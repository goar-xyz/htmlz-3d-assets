import { Script, Entity, Vec3 } from 'playcanvas';
import { WashPath } from './sedona_sunset_wash_path.js';
import { buildCorridor, confine } from './sedona_sunset_corridor.js';
import { buildLights, makeShadowRig, FOG, EXPOSURE } from './sedona_sunset_lighting_shadows.js';
import { installAerial } from './sedona_sunset_aerial_perspective.js';
import { buildAtmosphere } from './sedona_sunset_atmosphere_fx.js';
import { createAudio } from './sedona_sunset_audio_soundscape.js';
import { createPost } from './sedona_sunset_postprocessing.js';
import { createPerf } from './sedona_sunset_perf_governor.js';

const EYE_HEIGHT = 1.65;

export function startScene(app, options = {}) {
  const root = options.root || app.root;
  const path = new WashPath();
  const corridor = buildCorridor(path, options.terrain || null);
  const rig = buildLights(app, root);
  installAerial(app, { fogColor: FOG, density: 0.0014 });
  const atmosphere = buildAtmosphere(app, { parent: root, fogColor: FOG });
  const audio = createAudio({ path });
  const post = createPost(app, { exposure: EXPOSURE });
  const perf = createPerf(app, (tier) => post.setTier(tier));

  let cameraEntity = options.cameraEntity;
  if (!cameraEntity) {
    cameraEntity = new Entity('SedonaPlayerCamera');
    cameraEntity.addComponent('camera', {
      fov: 58,
      nearClip: 0.06,
      farClip: 9000,
    });
    root.addChild(cameraEntity);
  }

  const startPos = path.posAt(0);
  const player = {
    x: startPos.x,
    y: EYE_HEIGHT,
    z: startPos.z,
    vx: 0,
    vz: 0,
    yaw: startPos.yaw,
    pitch: 0,
  };

  let elapsed = 0;
  const keys = new Set();
  const onKeyDown = (e) => keys.add(e.code);
  const onKeyUp = (e) => keys.delete(e.code);
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  const update = (dt) => {
    elapsed += dt;
    const speed = 3.2;
    const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
    player.vx = (-sy * fwd + cy * strafe) * speed;
    player.vz = (-cy * fwd - sy * strafe) * speed;

    confine(corridor, player, dt);
    player.x += player.vx * dt;
    player.z += player.vz * dt;

    cameraEntity.setPosition(player.x, player.y, player.z);
    cameraEntity.setEulerAngles(player.pitch * 180 / Math.PI, player.yaw * 180 / Math.PI, 0);

    makeShadowRig(rig.sun, new Vec3(player.x, 0, player.z));
    atmosphere.update(dt, audio.api.windSpeed);
    audio.update(dt, elapsed);
    perf.update(dt);
  };

  return {
    path,
    corridor,
    rig,
    atmosphere,
    audio,
    post,
    perf,
    player,
    cameraEntity,
    update,
    dispose() {
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      }
      audio.dispose();
    },
  };
}

export class SedonaSunsetSceneOrchestratorScript extends Script {
  static scriptName = 'sedonaSunsetSceneOrchestrator';
  initialize() {
    this.runtime = startScene(this.app, { root: this.entity });
    this.on('destroy', () => this.runtime.dispose());
  }
  update(dt) {
    if (this.runtime) this.runtime.update(dt);
  }
}
