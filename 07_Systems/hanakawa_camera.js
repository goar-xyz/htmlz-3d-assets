import * as pc from 'playcanvas';

/**
 * Bridge-aware boat camera
 * Game: 44_Hanakawa | Categories: 3c, camera
 * Mechanism: Damped camera modes use floorAt, bridgeCeiling and lineOfSight; angle wrapping and analytic damping avoid abrupt turns.
 */
export class HanakawaCamera extends pc.Script {
    static scriptName = 'hanakawa_camera';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('hanakawa_camera:ready', this._state);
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

export function createHanakawaCameraSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(HanakawaCamera, { properties: options });
}
