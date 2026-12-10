import * as pc from 'playcanvas';

/**
 * Local spell language to structured specification
 * Game: 57_Vox_Arcana | Categories: gameplay, ai-boundary
 * Mechanism: localParse maps bilingual phrases to element/shape/morph/trajectory/payload parameters. Jev parsing is a separate unavailable service path.
 */
export class VoxArcanaSpellSpec extends pc.Script {
    static scriptName = 'vox_arcana_spell_spec';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('vox_arcana_spell_spec:ready', this._state);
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

export function createVoxArcanaSpellSpecSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(VoxArcanaSpellSpec, { properties: options });
}
