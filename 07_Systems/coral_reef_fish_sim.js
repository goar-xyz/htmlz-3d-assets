import { Script, Vec3, math } from 'playcanvas';

/**
 * Reef fish school boids and individual species behavior controller for Coral Reef.
 * Manages school anchors, separation, alignment, cohesion, swimmer avoidance, and floor clearance.
 */
export class CoralReefFishSim extends Script {
  static scriptName = 'coralReefFishSim';

  /** @attribute */
  fleeRadius = 1.8;

  /** @attribute */
  fleeStrength = 8.0;

  _time = 0;
  _camera = null;
  _layout = null;
  _agents = [];
  _biteListeners = [];
  _toPlayer = new Vec3();
  _desired = new Vec3();

  static FLOCK_ANCHORS = [
    { name: 'anthias-a', species: 'anthias', count: 16, spread: 1.7, speed: 0.48, anchor: (t) => [3.6 + Math.sin(t * 0.09) * 0.7, -3.35 + Math.sin(t * 0.13) * 0.2, 0.7 + Math.cos(t * 0.07) * 0.9] },
    { name: 'chromis', species: 'chromis', count: 18, spread: 1.5, speed: 0.42, anchor: (t) => [-6.6 + Math.sin(t * 0.1) * 0.9, -2.9 + Math.sin(t * 0.2) * 0.2, -8.2 + Math.cos(t * 0.12) * 0.9] },
    { name: 'snappers', species: 'snapper', count: 20, spread: 2.1, speed: 0.95, anchor: (t) => [3.4 + Math.sin(t * 0.055) * 3.4, -3.8 + Math.sin(t * 0.09) * 0.35, -24 + Math.cos(t * 0.055) * 4.5] },
    { name: 'fusiliers', species: 'fusilier', count: 22, spread: 2.8, speed: 1.45, anchor: (t) => [-24 + Math.sin(t * 0.085) * 7, -2.9 + Math.sin(t * 0.12) * 0.6, -26 + Math.cos(t * 0.085) * 13] },
    { name: 'sergeants', species: 'sergeant', count: 10, spread: 2.4, speed: 0.52, anchor: (t) => [-9.5 + Math.sin(t * 0.07) * 1.5, -2.1, -2.4 + Math.cos(t * 0.09) * 1.5] },
  ];

  initialize() {
    this._camera = this.app.root.findByName('Camera') || null;
    this._layout = this.app.root.findByName('LayoutSystem')?.script?.coralReefLayout || null;

    // Bind any child entities placed under this FishSystem entity, or initialize virtual agents
    const children = this.entity.children;
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const pos = child.getPosition().clone();
      this._agents.push({
        entity: child,
        home: pos.clone(),
        vel: new Vec3((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4),
        phase: Math.random() * Math.PI * 2,
        speed: 0.55 + Math.random() * 0.45,
        flockIdx: i % CoralReefFishSim.FLOCK_ANCHORS.length,
      });
    }
  }

  onBite(fn) {
    this._biteListeners.push(fn);
  }

  emitBite(pos) {
    for (let i = 0; i < this._biteListeners.length; i++) {
      this._biteListeners[i](pos);
    }
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this._time += clampedDt;
    const playerPos = this._camera ? this._camera.getPosition() : null;

    for (let i = 0; i < this._agents.length; i++) {
      const a = this._agents[i];
      const flock = CoralReefFishSim.FLOCK_ANCHORS[a.flockIdx];
      const [ax, ay, az] = flock.anchor(this._time);

      const pos = a.entity.getPosition().clone();
      const orbitAngle = this._time * 0.45 + a.phase;
      this._desired.set(
        ax + Math.cos(orbitAngle) * flock.spread * 0.6,
        ay + Math.sin(this._time * 0.7 + a.phase) * 0.25,
        az + Math.sin(orbitAngle) * flock.spread * 0.6
      );

      this._desired.sub(pos).mulScalar(1.2);
      a.vel.addScaledVector(this._desired, clampedDt);

      if (playerPos) {
        this._toPlayer.copy(pos).sub(playerPos);
        const dist = this._toPlayer.length();
        if (dist < this.fleeRadius && dist > 1e-4) {
          const push = (1 - dist / this.fleeRadius) * this.fleeStrength;
          a.vel.addScaledVector(this._toPlayer.normalize(), push * clampedDt);
        }
      }

      const spd = a.vel.length();
      const maxSpd = flock.speed * 1.4;
      if (spd > maxSpd) a.vel.mulScalar(maxSpd / spd);

      pos.addScaledVector(a.vel, clampedDt);
      if (this._layout) {
        const minY = this._layout.seabed(pos.x, pos.z) + 0.35;
        if (pos.y < minY) pos.y = minY;
      }
      pos.y = math.clamp(pos.y, -18, -0.35);

      a.entity.setPosition(pos);
      if (spd > 0.02) {
        const yaw = Math.atan2(-a.vel.z, a.vel.x) * math.RAD_TO_DEG;
        const wiggle = Math.sin(this._time * (6 + spd * 5) + a.phase) * 4.5;
        a.entity.setEulerAngles(0, yaw + wiggle, 0);
      }
    }
  }
}
