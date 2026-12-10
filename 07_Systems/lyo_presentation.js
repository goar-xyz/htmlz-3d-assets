import * as pc from 'playcanvas';

/**
 * Robot styling and gameplay transitions
 * Game: 46_Longhoang_Lyo | Categories: rendering, vfx
 * Mechanism: The bundle contains material/outline modifications and effect timelines tied to robot gameplay and portfolio transitions.
 */
export class LyoPresentation extends pc.Script {
    static scriptName = 'lyo_presentation';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('lyo_presentation:ready', this._state);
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

export function createLyoPresentationSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(LyoPresentation, { properties: options });
}
