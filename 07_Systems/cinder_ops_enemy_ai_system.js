import { Script, Vec3, Quat, Color, StandardMaterial } from 'playcanvas';

/**
 * Patrol, alert, and cover-seeking AI state machine
 */
export class CinderOpsEnemyAI extends Script {
  static scriptName = 'cinderOpsEnemyAI';
  initialize() { this.state = 'patrol'; }
  setAlert(targetPos) { this.state = 'combat'; this.target = new Vec3(targetPos.x, targetPos.y, targetPos.z); }
}
