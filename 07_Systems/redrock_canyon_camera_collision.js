import { Script, Vec3 } from 'playcanvas';

/**
 * Camera occlusion and terrain/tunnel wall collision resolver for PlayCanvas v2+.
 * Casts a ray from the vehicle anchor to the desired camera boom position and
 * pulls the camera forward if solid world geometry blocks the sightline.
 */
export class RedrockCanyonCameraCollision extends Script {
  static scriptName = 'redrockCanyonCameraCollision';

  /** @attribute */
  clearanceMargin = 0.45;

  /** @attribute */
  minDistance = 2.2;

  _dir = new Vec3();
  _result = new Vec3();

  resolveOcclusion(anchorPos, desiredPos) {
    this._dir.sub2(desiredPos, anchorPos);
    const dist = this._dir.length();
    if (dist < 0.01) return desiredPos;

    if (this.app.systems?.rigidbody) {
      const hit = this.app.systems.rigidbody.raycastFirst(anchorPos, desiredPos);
      if (hit && hit.entity) {
        const hitDist = anchorPos.distance(hit.point);
        const safeDist = Math.max(this.minDistance, hitDist - this.clearanceMargin);
        this._dir.normalize();
        this._result.copy(anchorPos).addScaled(this._dir, safeDist);
        return this._result;
      }
    }

    // Fallback floor clearance check
    this._result.copy(desiredPos);
    if (this._result.y < anchorPos.y + 0.6) {
      this._result.y = anchorPos.y + 0.6;
    }
    return this._result;
  }
}
