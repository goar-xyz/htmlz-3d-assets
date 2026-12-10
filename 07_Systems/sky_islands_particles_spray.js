import { Script, Vec3, Color, Curve } from 'playcanvas';

export class SkyIslandsParticlesSpray extends Script {
  static scriptName = 'skyIslandsParticlesSpray';

  wind = [1.6, 0.5];
  maxSprayParticles = 300;
  maxSmokeParticles = 80;
  spriteTexture = null;

  initialize() {
    this.time = 0;
    this.emitters = [];
    this._rs = 31;

    if (this.entity.particlesystem) {
      this._configureParticleComponent(this.entity.particlesystem);
    }

    this._onEmitSmoke = (pos) => {
      if (pos) this.spawnSmokeBurst(pos);
    };
    this.app.on('sky_islands:emit_smoke', this._onEmitSmoke);
    this.on('destroy', () => {
      this.app.off('sky_islands:emit_smoke', this._onEmitSmoke);
    });
  }

  _rng() {
    this._rs = (this._rs * 1664525 + 1013904223) >>> 0;
    return this._rs / 4294967296;
  }

  _configureParticleComponent(ps) {
    ps.numParticles = this.maxSprayParticles;
    ps.lifetime = 4.5;
    ps.rate = 0.02;
    ps.emitterExtents = new Vec3(3.2, 0.5, 3.2);
    ps.velocityGraph = new Curve([0, this.wind[0], 1, this.wind[0] * 1.4]);
    ps.colorGraph = new Curve([0, 0.95, 1, 0.85]);
    ps.alphaGraph = new Curve([0, 0.0, 0.15, 0.35, 1, 0.0]);
    ps.scaleGraph = new Curve([0, 0.5, 1, 2.2]);
    if (this.spriteTexture) {
      ps.colorMap = this.spriteTexture;
    }
    ps.play();
  }

  /**
   * Computes ballistic-drag particle position at age t:
   * p(a) = P0 + vt*a + (V0 - vt)*(1 - exp(-k*a))/k
   */
  sampleBallistic(p0, v0, dragK, terminalVy, age, out = new Vec3()) {
    const k = Math.max(1e-3, dragK);
    const ek = Math.exp(-k * age);
    const factor = (1 - ek) / k;
    const vtx = this.wind[0];
    const vty = terminalVy;
    const vtz = this.wind[1];
    out.set(
      p0.x + vtx * age + (v0.x - vtx) * factor,
      p0.y + vty * age + (v0.y - vty) * factor,
      p0.z + vtz * age + (v0.z - vtz) * factor
    );
    return out;
  }

  spawnSmokeBurst(origin) {
    for (let i = 0; i < Math.min(24, this.maxSmokeParticles); i++) {
      this.emitters.push({
        p0: new Vec3(origin.x, origin.y, origin.z),
        v0: new Vec3((this._rng() - 0.5) * 0.3, 1.4 + this._rng() * 0.4, (this._rng() - 0.5) * 0.3),
        k: 0.5,
        vty: 0.9,
        life: 5 + this._rng() * 2,
        age: this._rng() * 5,
        size: 0.3 + this._rng() * 0.15,
        grow: 0.3,
        color: new Color(0.85, 0.85, 0.88),
      });
    }
  }

  update(dt) {
    this.time += Math.min(dt, 0.05);
    for (let i = 0; i < this.emitters.length; i++) {
      const p = this.emitters[i];
      p.age = (p.age + dt) % p.life;
    }
  }
}
