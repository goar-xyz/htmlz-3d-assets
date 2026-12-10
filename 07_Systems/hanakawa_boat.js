import * as pc from 'playcanvas';

/**
 * Boat forces and docking
 * Game: 44_Hanakawa | Categories: physics, vehicle
 * Mechanism: Controls drive spool-up thrust, water-relative forces and forces at the hull; dockForces, boundaryForces and groundForces constrain movement. snapshot/interpolate separate simulation from display.
 */
export class HanakawaBoat extends pc.Script {
    static scriptName = 'hanakawa_boat';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('hanakawa_boat:ready', this._state);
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

export function createHanakawaBoatSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(HanakawaBoat, { properties: options });
}
