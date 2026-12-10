import { Script, Vec3, Color, StandardMaterial, Entity, Mesh, MeshInstance } from 'playcanvas';

/**
 * Spherical ocean shell for Tiny Planet.
 * Renders a translucent water sphere at sea level with animated surface shimmer
 * and provides waterline/wave height queries for boats and swimming.
 */
export class TinyPlanetOceanSystem extends Script {
  static scriptName = 'tinyPlanetOceanSystem';

  /** @attribute */
  seaRadius = 60.0;

  /** @attribute */
  waveAmplitude = 0.14;

  /** @attribute */
  waveSpeed = 1.25;

  _time = 0;
  _material = null;

  initialize() {
    this._material = new StandardMaterial();
    this._material.diffuse = new Color(0.08, 0.36, 0.52);
    this._material.specular = new Color(0.75, 0.88, 0.96);
    this._material.gloss = 0.86;
    this._material.opacity = 0.86;
    this._material.blendType = 2; // BLEND_NORMAL
    this._material.update();

    const ocean = new Entity('tiny_planet_ocean_sphere');
    ocean.addComponent('render', {
      type: 'sphere',
      material: this._material,
    });
    const d = this.seaRadius * 2;
    ocean.setLocalScale(d, d, d);
    this.entity.addChild(ocean);
    this._oceanEntity = ocean;
  }

  getWaveHeightAt(dir, time = this._time) {
    const phase = dir.x * 8.0 + dir.z * 6.5 + time * this.waveSpeed;
    const cross = dir.y * 9.5 - dir.x * 4.5 + time * this.waveSpeed * 0.7;
    return (Math.sin(phase) * 0.6 + Math.cos(cross) * 0.4) * this.waveAmplitude;
  }

  update(dt) {
    this._time += dt;
    if (this._material) {
      const shimmer = 0.84 + 0.04 * Math.sin(this._time * 0.8);
      this._material.gloss = shimmer;
      this._material.update();
    }
  }
}
