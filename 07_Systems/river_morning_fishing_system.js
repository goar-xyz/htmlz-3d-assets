import { Script, Vec3, math, KEY_SPACE, KEY_E } from 'playcanvas';

/**
 * Fly-fishing cast, drift, bite, strike, and reel tension state machine.
 * States: idle -> charging -> casting -> drifting -> biting -> fighting -> caught.
 */
export class RiverMorningFishingSystem extends Script {
  static scriptName = 'riverMorningFishingSystem';

  /** @attribute */
  waterSystemEntityName = 'RiverWater';

  /** @attribute */
  anglerEntityName = 'Angler';

  /** @attribute */
  rodEntityName = 'FishingRod';

  /** @attribute */
  chargeTime = 1.1;

  /** @attribute */
  castMinDist = 2.5;

  /** @attribute */
  castMaxDist = 16.0;

  static SPECIES = [
    { id: 'brook', name: 'Brook Trout', minLenCm: 18, maxLenCm: 36, strength: 0.85 },
    { id: 'brown', name: 'Brown Trout', minLenCm: 24, maxLenCm: 52, strength: 1.15 },
    { id: 'cutthroat', name: 'Cutthroat Trout', minLenCm: 22, maxLenCm: 44, strength: 1.0 },
    { id: 'rainbow', name: 'Rainbow Trout', minLenCm: 25, maxLenCm: 56, strength: 1.25 },
  ];

  state = 'idle';
  power = 0;
  tension = 0;
  lineLength = 0;
  _water = null;
  _angler = null;
  _rod = null;
  _bobberPos = new Vec3();
  _bobberVel = new Vec3();
  _stateTimer = 0;
  _biteWindow = 0;
  _fish = null;
  _fishDist = 0;
  _fishStamina = 0;

  initialize() {
    this._water = this.app.root.findByName(this.waterSystemEntityName)?.script?.riverMorningWaterSystem || null;
    this._angler = this.app.root.findByName(this.anglerEntityName) || this.entity;
    this._rod = this.app.root.findByName(this.rodEntityName) || null;
    if (this.app.mouse) {
      this.app.mouse.on('mousedown', this._onMouseDown, this);
      this.app.mouse.on('mouseup', this._onMouseUp, this);
    }
  }

  _onMouseDown(e) {
    if (e.button !== 0) return;
    if (this.state === 'idle') {
      this.state = 'charging';
      this.power = 0;
      this.app.fire('riverMorning:fishingState', this._snapshot());
    } else if (this.state === 'biting') {
      this._hookFish();
    } else if (this.state === 'drifting') {
      this._retrieveCast();
    }
  }

  _onMouseUp(e) {
    if (e.button !== 0) return;
    if (this.state === 'charging') {
      this._launchCast();
    }
  }

  _launchCast() {
    this.state = 'casting';
    const pos = this._angler.getPosition();
    const fwd = this._angler.forward;
    const dist = math.lerp(this.castMinDist, this.castMaxDist, this.power);
    const speed = Math.sqrt(dist * 9.81 / Math.sin(Math.PI / 3));
    this._bobberPos.set(pos.x, pos.y + 1.6, pos.z);
    this._bobberVel.set(fwd.x * speed * 0.86, speed * 0.5, fwd.z * speed * 0.86);
    this.lineLength = 0.5;
    this.app.fire('riverMorning:cast', { power: this.power, position: pos });
  }

  _hookFish() {
    const sp = RiverMorningFishingSystem.SPECIES[Math.floor(Math.random() * RiverMorningFishingSystem.SPECIES.length)];
    const lenCm = Math.round(math.lerp(sp.minLenCm, sp.maxLenCm, Math.random()));
    this._fish = { ...sp, lengthCm: lenCm };
    this._fishDist = this._bobberPos.distance(this._angler.getPosition());
    this._fishStamina = 1.0;
    this.tension = 0.35;
    this.state = 'fighting';
    this.app.fire('riverMorning:fishHooked', this._fish);
  }

  _retrieveCast() {
    this.state = 'idle';
    this.tension = 0;
    this.power = 0;
    this.app.fire('riverMorning:fishingState', this._snapshot());
  }

  _snapshot() {
    return {
      state: this.state,
      power: this.power,
      tension: this.tension,
      lineLength: this.lineLength,
      fish: this._fish,
      bobberPos: this._bobberPos,
    };
  }

  update(dt) {
    const kb = this.app.keyboard;
    const reeling = (this.app.mouse?.isPressed(0) || kb?.isPressed(KEY_SPACE));

    if (this.state === 'charging') {
      this.power = Math.min(1, this.power + dt / this.chargeTime);
    } else if (this.state === 'casting') {
      this._bobberVel.y -= 9.81 * dt;
      this._bobberPos.addScaled(this._bobberVel, dt);
      const wy = this._water ? this._water.getWaterHeight(this._bobberPos.x, this._bobberPos.z) : 0;
      if (this._bobberPos.y <= wy) {
        this._bobberPos.y = wy;
        const inWater = this._water ? this._water.sampleRiver(this._bobberPos.x, this._bobberPos.z).inWater : true;
        if (inWater) {
          this.state = 'drifting';
          this._stateTimer = 2.5 + Math.random() * 5.0;
          this.app.fire('riverMorning:splash', { position: this._bobberPos.clone(), strength: 0.6 });
        } else {
          this._retrieveCast();
        }
      }
    } else if (this.state === 'drifting') {
      if (this._water) {
        const s = this._water.sampleRiver(this._bobberPos.x, this._bobberPos.z);
        this._bobberPos.x += s.flowDir.x * s.speed * 0.45 * dt;
        this._bobberPos.z += s.flowDir.y * s.speed * 0.45 * dt;
        this._bobberPos.y = s.waterY;
      }
      this._stateTimer -= dt;
      if (this._stateTimer <= 0) {
        this.state = 'biting';
        this._biteWindow = 1.6;
        this.app.fire('riverMorning:bite', { position: this._bobberPos.clone() });
      }
    } else if (this.state === 'biting') {
      this._biteWindow -= dt;
      if (kb?.wasPressed(KEY_E)) {
        this._hookFish();
      } else if (this._biteWindow <= 0) {
        this.state = 'drifting';
        this._stateTimer = 3.0 + Math.random() * 4.0;
      }
    } else if (this.state === 'fighting') {
      const pull = this._fish.strength * (0.4 + 0.6 * Math.abs(Math.sin(performance.now() * 0.004)));
      if (reeling) {
        this.tension = Math.min(1.05, this.tension + (0.42 + pull * 0.35) * dt);
        this._fishDist = Math.max(0, this._fishDist - (1.8 - pull * 0.7) * dt);
      } else {
        this.tension = Math.max(0.08, this.tension - 0.55 * dt);
        this._fishDist += pull * 0.6 * dt;
      }
      this._fishStamina = Math.max(0, this._fishStamina - 0.08 * dt);

      if (this.tension >= 1.0) {
        this.app.fire('riverMorning:lineSnap', this._fish);
        this._fish = null;
        this._retrieveCast();
      } else if (this._fishDist <= 0.8) {
        this.state = 'caught';
        this._stateTimer = 2.8;
        this.app.fire('riverMorning:fishCaught', this._fish);
      }
    } else if (this.state === 'caught') {
      this._stateTimer -= dt;
      if (this._stateTimer <= 0) {
        this._fish = null;
        this._retrieveCast();
      }
    }

    if (this._rod) {
      const bend = this.state === 'fighting' ? this.tension * 28 : this.state === 'charging' ? -this.power * 22 : 0;
      this._rod.setLocalEulerAngles(bend, 0, 0);
    }

    this.app.fire('riverMorning:fishingState', this._snapshot());
  }

  destroy() {
    if (this.app.mouse) {
      this.app.mouse.off('mousedown', this._onMouseDown, this);
      this.app.mouse.off('mouseup', this._onMouseUp, this);
    }
  }
}
