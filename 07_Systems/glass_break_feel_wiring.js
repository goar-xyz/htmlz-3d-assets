import { Script } from 'playcanvas';

/**
 * Connects shooting hit/miss/fire events to slow-mo, fracture, liquid splash, tracer, and audio systems.
 */
export class GlassBreakFeelWiring extends Script {
  static scriptName = 'glassBreakFeelWiring';

  initialize() {
    const cam = this.app.root.findByName('Camera') || this.entity;
    const shooting = cam.script?.glassBreakShootingSystem;
    const slowmo = this.app.root.findByName('SlowMo')?.script?.glassBreakSlowmoSystem;
    const fracture = this.app.root.findByName('Fracture')?.script?.glassBreakFractureSystem;
    const liquid = this.app.root.findByName('Liquid')?.script?.glassBreakLiquidSplash;
    const audio = this.app.root.findByName('Audio')?.script?.glassBreakAudioSystem;
    const tracer = this.app.root.findByName('Tracer')?.script?.glassBreakBulletTracer;

    if (!shooting) return;
    shooting.onFire((origin, dir) => {
      audio?.playGunshot();
      tracer?.fire(origin, null, dir);
    });
    shooting.onHit((bottle, point, normal, dir) => {
      bottle.enabled = false;
      slowmo?.trigger();
      fracture?.shatter(point, dir);
      liquid?.spawn(point, dir);
      audio?.playShatter();
    });
    shooting.onMiss(() => {
      audio?.playWoodImpact();
    });
  }
}
