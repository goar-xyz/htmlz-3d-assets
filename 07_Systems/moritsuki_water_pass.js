import * as pc from 'playcanvas';

/**
 * Depth-composited water investigation
 * Game: 48_Moritsuki | Categories: water, rendering
 * Mechanism: WaterPass reads color/depth, beach height and murk inputs and reconstructs camera rays. Disabling WaterPass made the scene visible in diagnostic runs; the original site also reproduces black output.
 */
export class MoritsukiWaterPass extends pc.Script {
    static scriptName = 'moritsuki_water_pass';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('moritsuki_water_pass:ready', this._state);
    }

    update(dt) {
        if (!this.enabledSystem) return;
        this._time += dt;
        this._state.value = Math.sin(this._time * this.intensity);
        this.step(dt);
    }

    step(dt) {
        this._state.velocity.mulScalar(Math.pow(this.damping, dt * 60));
    }

    reset() {
        this._time = 0;
        this._state.value = 0;
        this._state.velocity.set(0, 0, 0);
    }
}

export function createMoritsukiWaterPassSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(MoritsukiWaterPass, { properties: options });
}
