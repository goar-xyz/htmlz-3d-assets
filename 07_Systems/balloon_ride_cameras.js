import { Script, Vec3 } from 'playcanvas';

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class BalloonRideCameras extends Script {
  static scriptName = 'balloonRideCameras';

  targetEntity = null;
  groundHeightFn = null;
  envelopeCenterY = 13.5;

  initialize() {
    this.view = 'chase';
    this.chase = { yaw: 0, pitch: 14 * DEG, dist: 52 };
    this.look = { yaw: 0, pitch: -24 * DEG };
    this.cur = { yaw: 0, pitch: 14 * DEG, dist: 52, lyaw: 0, lpitch: -24 * DEG };
    this.drag = null;
    this._eye = new Vec3();
    this._target = new Vec3();
    this.baseNear = this.entity.camera ? this.entity.camera.nearClip : 0.3;
    this.baseFov = this.entity.camera ? this.entity.camera.fov : 60;

    this.app.on('balloon_ride:toggle_view', () => this.toggle());
    this.app.on('balloon_ride:set_view', (v) => this.setView(v));

    if (typeof window !== 'undefined' && this.app.graphicsDevice?.canvas) {
      const el = this.app.graphicsDevice.canvas;
      el.style.touchAction = 'none';
      this._onDown = (e) => {
        if (e.target?.dataset?.btn) return;
        this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        el.setPointerCapture?.(e.pointerId);
      };
      this._onMove = (e) => {
        if (!this.drag || e.pointerId !== this.drag.id) return;
        const dx = e.clientX - this.drag.x;
        const dy = e.clientY - this.drag.y;
        this.drag.x = e.clientX;
        this.drag.y = e.clientY;
        const k = e.pointerType === 'touch' ? 1.4 : 1;
        if (this.view === 'basket') {
          this.look.yaw -= dx * 0.0045 * k;
          this.look.pitch = clamp(this.look.pitch - dy * 0.0035 * k, -89 * DEG, 60 * DEG);
        } else {
          this.chase.yaw -= dx * 0.005 * k;
          this.chase.pitch = clamp(this.chase.pitch + dy * 0.004 * k, -15 * DEG, 75 * DEG);
        }
      };
      this._onUp = (e) => {
        if (this.drag?.id === e.pointerId) this.drag = null;
      };
      this._onWheel = (e) => {
        e.preventDefault();
        this.chase.dist = clamp(this.chase.dist * Math.exp(e.deltaY * 0.0008), 30, 95);
      };
      el.addEventListener('pointerdown', this._onDown);
      el.addEventListener('pointermove', this._onMove);
      el.addEventListener('pointerup', this._onUp);
      el.addEventListener('pointercancel', this._onUp);
      el.addEventListener('wheel', this._onWheel, { passive: false });
    }
  }

  toggle() {
    this.setView(this.view === 'basket' ? 'chase' : 'basket');
  }

  setView(v) {
    this.view = v;
    this.app.fire('balloon_ride:view_changed', v);
  }

  snap() {
    Object.assign(this.cur, {
      yaw: this.chase.yaw,
      pitch: this.chase.pitch,
      dist: this.chase.dist,
      lyaw: this.look.yaw,
      lpitch: this.look.pitch,
    });
  }

  behind(dirX, dirZ) {
    this.chase.yaw = Math.atan2(-dirX, -dirZ);
  }

  update(dt) {
    if (this.view === 'free' || !this.targetEntity) return;
    const k = 1 - Math.exp(-dt * 6);
    const c = this.cur;
    c.yaw += (this.chase.yaw - c.yaw) * k;
    c.pitch += (this.chase.pitch - c.pitch) * k;
    c.dist += (this.chase.dist - c.dist) * k;
    c.lyaw += (this.look.yaw - c.lyaw) * (1 - Math.exp(-dt * 12));
    c.lpitch += (this.look.pitch - c.lpitch) * (1 - Math.exp(-dt * 12));

    const bPos = this.targetEntity.getPosition();
    const ground = (x, z) => (this.groundHeightFn ? this.groundHeightFn(x, z) : 0);
    let near = this.baseNear;
    let fov = this.baseFov;

    if (this.view === 'chase') {
      const tx = bPos.x;
      const ty = bPos.y + this.envelopeCenterY - 2;
      const tz = bPos.z;
      const cp = Math.cos(c.pitch);
      const x = tx + Math.sin(c.yaw) * cp * c.dist;
      const y = Math.max(ty + Math.sin(c.pitch) * c.dist, Math.max(ground(x, z), 0) + 2.5);
      const z = tz + Math.cos(c.yaw) * cp * c.dist;
      this.entity.setPosition(x, y, z);
      this._target.set(tx, ty, tz);
      this.entity.lookAt(this._target);
    } else {
      const down = clamp((-c.lpitch - 40 * DEG) / (45 * DEG), 0, 1);
      const lean = 0.12 + 0.62 * down;
      const lx = -Math.sin(c.lyaw);
      const lz = -Math.cos(c.lyaw);
      const sideX = Math.abs(lx) > Math.abs(lz) ? Math.sign(lx) : 0;
      const sideZ = Math.abs(lx) > Math.abs(lz) ? 0 : Math.sign(lz);
      const along = 0.3 * down;
      this._eye.set(
        bPos.x + sideX * lean + sideZ * along,
        bPos.y + 1.52 + 0.22 * down,
        bPos.z + sideZ * lean - sideX * along
      );
      const cp = Math.cos(c.lpitch);
      this._target.set(
        this._eye.x - Math.sin(c.lyaw) * cp,
        this._eye.y + Math.sin(c.lpitch),
        this._eye.z - Math.cos(c.lyaw) * cp
      );
      this.entity.setPosition(this._eye);
      this.entity.lookAt(this._target);
      near = 0.06;
      fov = 72;
    }

    if (this.entity.camera && (this.entity.camera.nearClip !== near || this.entity.camera.fov !== fov)) {
      this.entity.camera.nearClip = near;
      this.entity.camera.fov = fov;
    }
  }
}
