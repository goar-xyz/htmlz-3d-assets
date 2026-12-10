import { Script, Vec3, math } from 'playcanvas';

const HOUR_START = 16.95;
const HOUR_END = 17.42;
const FINISH_R = 20;
const STAND_R = 9;

/**
 * Core game loop and progression state machine ('title' -> 'ride' -> 'finish')
 * for Valley Ride. Drives golden-hour climb progression to the summit campfire at sunset.
 */
export class ValleyRideGame extends Script {
  static scriptName = 'valleyRideGame';

  /** @attribute */
  driveTime = true;

  state = 'title'; // 'title' | 'ride' | 'finish'
  rideTime = 0;
  progress = 0;
  route = [];
  firePos = new Vec3(0, 0, 0);

  _segLen = [];
  _totalLen = 0;
  _arrivedT = -1;
  _ended = false;
  _onFinish = null;

  setRoute(routePoints, summitFirePos, onFinish) {
    this.route = routePoints || [];
    if (summitFirePos) this.firePos.copy(summitFirePos);
    this._onFinish = onFinish || null;
    this._segLen = [];
    this._totalLen = 0;
    for (let i = 0; i + 1 < this.route.length; i++) {
      const l = Math.hypot(this.route[i + 1][0] - this.route[i][0], this.route[i + 1][1] - this.route[i][1]);
      this._segLen.push(l);
      this._totalLen += l;
    }
  }

  startRide(todScript) {
    this.state = 'ride';
    this.rideTime = 0;
    this._arrivedT = -1;
    this._ended = false;
    if (this.driveTime && todScript) {
      todScript.frozen = true;
      todScript.setHour(HOUR_START);
    }
  }

  pickManualTime() {
    this.driveTime = false;
  }

  updateProgress(dt, horsePos, todScript) {
    if (this.state === 'title') return;
    if (this.state === 'ride') this.rideTime += dt;

    // Nearest point along route
    if (this.route.length > 1 && this._totalLen > 0) {
      let bestDist = Infinity;
      let bestAlong = 0;
      let acc = 0;
      for (let i = 0; i + 1 < this.route.length; i++) {
        const ax = this.route[i][0], az = this.route[i][1];
        const bx = this.route[i + 1][0], bz = this.route[i + 1][1];
        const dx = bx - ax, dz = bz - az;
        const l2 = dx * dx + dz * dz || 1;
        const t = math.clamp(((horsePos.x - ax) * dx + (horsePos.z - az) * dz) / l2, 0, 1);
        const d = Math.hypot(horsePos.x - (ax + dx * t), horsePos.z - (az + dz * t));
        if (d < bestDist) {
          bestDist = d;
          bestAlong = acc + this._segLen[i] * t;
        }
        acc += this._segLen[i];
      }
      this.progress = math.clamp(bestAlong / this._totalLen, 0, 1);
    }

    if (this.driveTime && todScript) {
      todScript.setHour(math.lerp(HOUR_START, HOUR_END, this.progress));
    }

    const dFire = Math.hypot(horsePos.x - this.firePos.x, horsePos.z - this.firePos.z);
    if (dFire <= FINISH_R && !this._ended) {
      if (this._arrivedT < 0) this._arrivedT = 0;
      this._arrivedT += dt;
      if (dFire <= STAND_R || this._arrivedT > 2.5) {
        this._ended = true;
        this.state = 'finish';
        this._onFinish?.(this.rideTime);
      }
    }
  }
}
