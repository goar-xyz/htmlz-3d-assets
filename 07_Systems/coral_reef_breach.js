import { Script, Vec3, math } from 'playcanvas';

/**
 * Water surface breach VFX, lens wetness timer, and exposure auto-metering for Coral Reef.
 */
export class CoralReefBreach extends Script {
  static scriptName = 'coralReefBreach';

  wetTime = 10;
  wetness = 0;
  glare = 0;
  submerged = true;
  exposure = 1.0;

  _waves = null;
  _layout = null;
  _particles = null;
  _swimmer = null;
  _post = null;
  _at = new Vec3();
  _ahead = new Vec3();

  initialize() {
    this._waves = this.app.root.findByName('WaveSystem')?.script?.coralReefWaves || null;
    this._layout = this.app.root.findByName('LayoutSystem')?.script?.coralReefLayout || null;
    this._particles = this.app.root.findByName('ParticleSystem')?.script?.coralReefParticles || null;
    this._post = this.entity.script?.coralReefPost || null;
    this._swimmer = this.entity.script?.coralReefSwimmer || null;

    if (this._swimmer) {
      this._swimmer.on((type, data) => this._onSwimmerEvent(type, data));
    }
  }

  _surfacePoint(distance, spread = 0) {
    this._ahead.copy(this.entity.forward);
    this._ahead.y = 0;
    if (this._ahead.lengthSq() > 1e-6) this._ahead.normalize();
    this._at.copy(this.entity.getPosition()).addScaledVector(this._ahead, distance);
    this._at.x += (Math.random() - 0.5) * spread;
    this._at.z += (Math.random() - 0.5) * spread;
    this._at.y = this._waves ? this._waves.waveHeight(this._at.x, this._at.z) : 0;
    return this._at;
  }

  _onSwimmerEvent(type, data) {
    if (!this._particles) return;
    if (type === 'breach') {
      for (let i = 0; i < 7; i++) {
        this._particles.spawnSpray(this._surfacePoint(0.45 + Math.random() * 1.2, 1.7), 24, 1.5 + (data.speed || 0) * 0.55);
      }
    } else if (type === 'surface') {
      this._particles.spawnSpray(this._surfacePoint(0.7, 0.8), 16, 0.5);
    } else if (type === 'splashdown') {
      for (let i = 0; i < 4; i++) {
        this._particles.spawnSpray(this._surfacePoint(0.4 + Math.random(), 1.4), 24, 0.6 + (data.speed || 0) * 0.5);
      }
    } else if (type === 'breath') {
      this._at.copy(this.entity.getPosition()).addScaledVector(this.entity.forward, 0.5);
      this._at.y -= 0.4;
      this._particles.spawnBubbles(this._at, 18);
    }
  }

  update(dt) {
    const pos = this.entity.getPosition();
    const waveY = this._waves ? this._waves.waveHeight(pos.x, pos.z) : 0;
    const below = pos.y < waveY;

    if (below !== this.submerged) {
      this.submerged = below;
      if (!below) {
        this.wetTime = 0;
        this.wetness = 1;
        this.glare = 1;
      } else {
        if (this._particles) {
          for (let i = 0; i < 5; i++) {
            this._at.copy(pos).addScaledVector(this.entity.forward, 0.5 + Math.random() * 1.1);
            this._at.x += (Math.random() - 0.5) * 1.1;
            this._at.z += (Math.random() - 0.5) * 1.1;
            this._at.y = Math.min(this._at.y, -0.15) - Math.random() * 0.5;
            this._particles.spawnBubbles(this._at, 28);
          }
        }
        this.wetness = 0;
        this.glare = 0;
      }
    }

    this.wetTime += dt;
    this.glare *= Math.exp(-dt * 2.4);

    if (this._post) {
      this._post.wetTime = this.wetTime;
      this._post.wetness = this.wetness * Math.max(0, 1 - Math.max(0, this.wetTime - 1.4) / 1.4);
    }

    const down = math.smoothstep(-this.entity.forward.y, 0.35, 0.95);
    const floorY = this._layout ? this._layout.seabed(pos.x, pos.z) : -5;
    const close = 1 - math.smoothstep(pos.y - floorY, 0.8, 2.6);
    this.exposure = 1 + this.glare * 0.3 - down * close * 0.26;
    if (this.app.scene) {
      this.app.scene.exposure = this.exposure;
    }
  }
}
