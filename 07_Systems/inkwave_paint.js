import * as pc from 'playcanvas';

/**
 * GPU painting and CPU surface ownership
 * Game: 45_Inkwave | Categories: rendering, gameplay
 * Mechanism: Paint appearance and gameplay ownership are separate concerns; the CPU grid supports movement/team queries while the GPU represents marks.
 */
export class InkwavePaint extends pc.Script {
    static scriptName = 'inkwave_paint';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('inkwave_paint:ready', this._state);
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

export function createInkwavePaintSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(InkwavePaint, { properties: options });
}
