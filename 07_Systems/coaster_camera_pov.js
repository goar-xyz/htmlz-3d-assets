import { Script, Vec3, Quat, Mat4 } from 'playcanvas';

export const SEAT = { x: -0.37, y: 1.355, z: -0.2 };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (current, target, rate, dt) => lerp(current, target, 1 - Math.exp(-rate * dt));
const deg = (d) => (d * Math.PI) / 180;

function hash2(x, y, seed = 0) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function valueNoise2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(ix, iy, seed), hash2(ix + 1, iy, seed), u), lerp(hash2(ix, iy + 1, seed), hash2(ix + 1, iy + 1, seed), u), v);
}

export function createPOV({ ride, leadCarEntity }) {
  const eye = new Vec3(), localEye = new Vec3();
  const carRot = new Quat(), lookQ = new Quat(), finalQ = new Quat();
  const look = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0, idle: 0 };
  const head = { dip: 0, sway: 0, push: 0, peer: 0 };

  return {
    look,
    reset() { head.dip = head.sway = head.push = head.peer = 0; },
    addLook(dx, dy) {
      look.targetYaw = clamp(look.targetYaw - dx, -deg(165), deg(165));
      look.targetPitch = clamp(look.targetPitch - dy, -deg(65), deg(80));
      look.idle = 0;
    },
    recentre() { look.targetYaw = 0; look.targetPitch = 0; },
    update(cameraEntity, dt, time, { shake = 1 } = {}) {
      const s = ride.state;
      const mat = leadCarEntity ? leadCarEntity.getWorldTransform() : new Mat4();
      carRot.setFromMat4(mat);

      head.dip = damp(head.dip, clamp((s.gNormal - 1) * -0.018, -0.055, 0.035), 7, dt);
      head.sway = damp(head.sway, clamp(-s.gLateral * 0.025, -0.045, 0.045), 6, dt);
      head.push = damp(head.push, clamp(s.gLong * 0.045, -0.04, 0.04), 5, dt);

      const k = clamp(s.v / 32, 0, 1.1);
      const rough = shake * (0.12 + k * k) * (s.v > 0.3 ? 1 : 0);
      const nx = valueNoise2(time * 23, 1.3) - 0.5;
      const ny = valueNoise2(time * 27, 7.7) - 0.5;
      const nz = valueNoise2(time * 9, 3.1) - 0.5;
      const chain = s.section === 'lift' || s.section === 'top'
        ? Math.max(0, Math.sin((s.s / 0.92) * Math.PI * 2)) ** 8 * 0.003 : 0;

      localEye.set(
        SEAT.x + head.sway + nx * 0.008 * rough,
        SEAT.y + head.dip + ny * 0.01 * rough - chain * shake,
        SEAT.z + head.push,
      );
      mat.transformPoint(localEye, eye);

      look.idle += dt;
      if (look.idle > 3.5 && s.v > 16) {
        look.targetYaw = damp(look.targetYaw, 0, 1.2, dt);
        look.targetPitch = damp(look.targetPitch, 0, 1.2, dt);
      }
      look.yaw = damp(look.yaw, look.targetYaw, 14, dt);
      look.pitch = damp(look.pitch, look.targetPitch, 14, dt);

      const peer = s.section === 'drop' && s.v < 9 && look.idle > 1 ? 1 : 0;
      head.peer = damp(head.peer, peer, 1.4, dt);
      const restPitch = -11 - head.peer * 7;

      const rx = (look.pitch * 180) / Math.PI + restPitch + ((nz * 0.005 + ny * 0.004) * rough * 180) / Math.PI;
      const ry = (look.yaw * 180) / Math.PI + (nx * 0.004 * rough * 180) / Math.PI;
      const rz = (nx * 0.005 * rough * 180) / Math.PI;
      lookQ.setFromEulerAngles(rx, ry, rz);
      finalQ.mul2(carRot, lookQ);

      if (cameraEntity) {
        cameraEntity.setPosition(eye);
        cameraEntity.setRotation(finalQ);
        if (cameraEntity.camera) cameraEntity.camera.fov = 76 + k * k * 9;
      }
      return 76 + k * k * 9;
    },
  };
}

export class CoasterCameraPov extends Script {
  static scriptName = 'coasterCameraPov';
  initialize() {
    this.pov = null;
    this.elapsed = 0;
  }
  bind({ ride, leadCarEntity }) {
    this.pov = createPOV({ ride, leadCarEntity });
    return this.pov;
  }
  update(dt) {
    this.elapsed += dt;
    if (this.pov) this.pov.update(this.entity, dt, this.elapsed);
  }
}
