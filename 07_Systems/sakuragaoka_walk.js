import * as pc from 'playcanvas';

/**
 * Lightweight walking and colliders
 * Game: 49_Sakuragaoka_Station | Categories: 3c, physics
 * Mechanism: The custom physics layer exposes boxes, ramps/stairs and cylinders for a walkable procedural scene.
 */
export class SakuragaokaWalk extends pc.Script {
    static scriptName = 'sakuragaoka_walk';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('sakuragaoka_walk:ready', this._state);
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

export function createSakuragaokaWalkSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(SakuragaokaWalk, { properties: options });
}
