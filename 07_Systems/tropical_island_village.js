import { Script, Vec3, math } from 'playcanvas';

/**
 * Animates moored outrigger canoes on the ocean wave field and flickers village lanterns at night.
 */
export class TropicalIslandVillage extends Script {
  static scriptName = 'tropicalIslandVillage';

  _boats = [];
  _lamps = [];
  _time = 0;
  _waveNormal = new Vec3();

  initialize() {
    this.oceanSimEntity = null;
    this.timeOfDayEntity = null;
  }

  registerMooredBoat(entity, baseY = 0, yawDeg = 0) {
    const pos = entity.getPosition();
    this._boats.push({ entity, baseX: pos.x, baseY, baseZ: pos.z, yawDeg });
  }

  registerLanternLight(entity, baseIntensity = 2.6, phase = 0) {
    this._lamps.push({ entity, baseIntensity, phase });
  }

  update(dt) {
    this._time += dt;
    const ocean = this.oceanSimEntity?.script?.tropicalIslandOceanSim;
    const tod = this.timeOfDayEntity?.script?.tropicalIslandTimeOfDay;
    const night = tod ? tod.nightFactor : 0;
    const lampAlpha = math.smoothstep(0.15, 0.5, night);

    for (const b of this._boats) {
      if (ocean) {
        const y = ocean.sampleHeight(b.baseX, b.baseZ);
        ocean.sampleNormal(b.baseX, b.baseZ, this._waveNormal);
        const pitch = Math.asin(math.clamp(-this._waveNormal.z, -0.35, 0.35)) * math.RAD_TO_DEG * 0.65;
        const roll = Math.asin(math.clamp(this._waveNormal.x, -0.35, 0.35)) * math.RAD_TO_DEG * 0.65;
        b.entity.setPosition(b.baseX, b.baseY + y, b.baseZ);
        b.entity.setEulerAngles(pitch, b.yawDeg, roll);
      }
    }

    for (const l of this._lamps) {
      if (!l.entity.light) continue;
      const flicker = 1 + 0.08 * Math.sin(this._time * 11 + l.phase) + 0.04 * Math.sin(this._time * 23 + l.phase * 1.7);
      l.entity.light.intensity = l.baseIntensity * lampAlpha * flicker;
      l.entity.enabled = lampAlpha > 0.02;
    }
  }
}
