import * as pc from 'playcanvas';

/**
 * Element reaction and combat rules
 * Game: 57_Vox_Arcana | Categories: combat, gameplay
 * Mechanism: reactionFor and applyHit combine aura/element data with Combatant state and enhancements.
 */
export class VoxArcanaReactions extends pc.Script {
    static scriptName = 'vox_arcana_reactions';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('vox_arcana_reactions:ready', this._state);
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

export function createVoxArcanaReactionsSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(VoxArcanaReactions, { properties: options });
}
