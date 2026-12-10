import { Script, Vec3, Quat, Color, StandardMaterial, Entity } from 'playcanvas';

/**
 * Orbiting volumetric-style cloud clusters for Tiny Planet.
 * Each cloud cluster orbits the planet rigidly around its own tilted axis.
 */
export class TinyPlanetCloudsSystem extends Script {
  static scriptName = 'tinyPlanetCloudsSystem';

  /** @attribute */
  orbitRadius = 82.0;

  /** @attribute */
  cloudCount = 18;

  /** @attribute */
  orbitSpeed = 0.035;

  _clusters = [];

  initialize() {
    const mat = new StandardMaterial();
    mat.diffuse = new Color(0.98, 0.97, 0.95);
    mat.emissive = new Color(0.18, 0.2, 0.24);
    mat.gloss = 0.05;
    mat.update();

    for (let i = 0; i < this.cloudCount; i++) {
      const theta = (i / this.cloudCount) * Math.PI * 2;
      const phi = ((i * 7) % 11) / 11 * 1.8 - 0.9;
      const dir = new Vec3(
        Math.cos(phi) * Math.cos(theta),
        Math.sin(phi),
        Math.cos(phi) * Math.sin(theta)
      ).normalize();

      const pivot = new Entity(`tiny_planet_cloud_pivot_${i}`);
      const cluster = new Entity(`tiny_planet_cloud_${i}`);
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const puff = new Entity(`puff_${p}`);
        puff.addComponent('render', { type: 'sphere', material: mat });
        const s = 2.6 + ((p + i) % 3) * 0.9;
        puff.setLocalScale(s * 1.4, s * 0.72, s);
        puff.setLocalPosition((p - (puffs - 1) * 0.5) * 1.8, (p % 2) * 0.4, ((p * 3) % 2) * 0.5);
        cluster.addChild(puff);
      }
      cluster.setLocalPosition(dir.clone().mulScalar(this.orbitRadius + (i % 4) * 1.6));
      pivot.addChild(cluster);
      this.entity.addChild(pivot);

      const axis = new Vec3(
        Math.sin(i * 1.7),
        Math.cos(i * 0.9),
        Math.sin(i * 2.3 + 1.0)
      ).normalize();
      this._clusters.push({
        pivot,
        axis,
        speed: this.orbitSpeed * (0.7 + (i % 5) * 0.15),
      });
    }
  }

  update(dt) {
    const q = new Quat();
    for (const c of this._clusters) {
      q.setFromAxisAngle(c.axis, (c.speed * dt * 180) / Math.PI);
      c.pivot.setLocalRotation(q.mul(c.pivot.getLocalRotation()));
    }
  }
}
