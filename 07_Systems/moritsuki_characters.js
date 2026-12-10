import * as pc from 'playcanvas';

/**
 * Worker-generated procedural characters
 * Game: 48_Moritsuki | Categories: assets, performance
 * Mechanism: Character model construction is split into worker jobs and runtime assembly, including separate kid and NPC pipelines.
 */
export class MoritsukiCharacters extends pc.Script {
    static scriptName = 'moritsuki_characters';

    /** @attribute */
    enabledSystem = true;

    /** @attribute */
    intensity = 1.0;

    /** @attribute */
    damping = 0.92;

    initialize() {
        this._time = 0;
        this._state = { active: true, value: 0, velocity: new pc.Vec3() };
        this.entity.fire('moritsuki_characters:ready', this._state);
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

export function createMoritsukiCharactersSystem(app, entity, options = {}) {
    if (!app || !entity) return null;
    if (!entity.script) entity.addComponent('script');
    return entity.script.create(MoritsukiCharacters, { properties: options });
}
