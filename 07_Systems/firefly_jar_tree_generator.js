import { Script, Vec3, Quat, math } from 'playcanvas';

class SeededRandom {
  constructor(seed) {
    this.w = (123456789 + seed) | 0;
    this.z = (987654321 - seed) | 0;
  }
  value(max = 1, min = 0) {
    this.z = (36969 * (this.z & 65535) + (this.z >> 16)) | 0;
    this.w = (18000 * (this.w & 65535) + (this.w >> 16)) | 0;
    const normalized = (((this.z << 16) + (this.w & 65535)) >>> 0) / 4294967296;
    return min + (max - min) * normalized;
  }
}

export function compileTreeData(preset) {
  const rng = new SeededRandom(preset.seed);
  const branches = { positions: [], normals: [], uvs: [], indices: [] };
  const leaves = { positions: [], normals: [], uvs: [], indices: [] };
  const queue = [];

  const qTmp = new Quat();
  const vTmp = new Vec3();

  const growBranch = (origin, orientation, length, radius, level) => {
    const sections = preset.branch.sections[level];
    const segments = preset.branch.segments[level];
    const taper = preset.branch.taper[level];
    const gnarliness = preset.branch.gnarliness[level];
    const twist = preset.branch.twist[level];
    const secLen = length / sections;
    const secData = [];
    const curOrigin = origin.clone();
    const curQuat = orientation.clone();

    for (let i = 0; i <= sections; i++) {
      const t = i / sections;
      const r = radius * (1 - taper * t);
      secData.push({ origin: curOrigin.clone(), orientation: curQuat.clone(), radius: r });

      const baseIdx = branches.positions.length / 3;
      for (let j = 0; j <= segments; j++) {
        const ang = (j / segments) * Math.PI * 2;
        vTmp.set(Math.cos(ang), 0, Math.sin(ang));
        curQuat.transformVector(vTmp, vTmp);
        branches.positions.push(curOrigin.x + vTmp.x * r, curOrigin.y + vTmp.y * r, curOrigin.z + vTmp.z * r);
        branches.normals.push(vTmp.x, vTmp.y, vTmp.z);
        branches.uvs.push(j / segments, t * preset.bark.textureScaleY);
      }
      if (i > 0) {
        const prev = baseIdx - (segments + 1);
        for (let j = 0; j < segments; j++) {
          branches.indices.push(prev + j, prev + j + 1, baseIdx + j);
          branches.indices.push(prev + j + 1, baseIdx + j + 1, baseIdx + j);
        }
      }

      if (i < sections) {
        vTmp.set(0, secLen, 0);
        curQuat.transformVector(vTmp, vTmp);
        curOrigin.add(vTmp);
        qTmp.setFromEulerAngles(
          rng.value(gnarliness, -gnarliness) * math.RAD_TO_DEG,
          twist * math.RAD_TO_DEG,
          rng.value(gnarliness, -gnarliness) * math.RAD_TO_DEG
        );
        curQuat.mul(qTmp);
      }
    }

    if (level < preset.branchLevels) {
      const childCount = preset.branch.children[level];
      const startT = preset.branch.start[level + 1];
      for (let c = 0; c < childCount; c++) {
        const u = startT + ((1 - startT) * c) / Math.max(1, childCount);
        const si = Math.min(secData.length - 1, Math.floor(u * (secData.length - 1)));
        const sec = secData[si];
        const angle = preset.branch.angle[level + 1];
        const radAngle = (c / Math.max(1, childCount)) * 360 + rng.value(25, -25);
        const childQ = sec.orientation.clone();
        qTmp.setFromEulerAngles(angle, radAngle, 0);
        childQ.mul(qTmp);
        queue.push({
          origin: sec.origin.clone(),
          orientation: childQ,
          length: preset.branch.length[level + 1] * rng.value(1.15, 0.85),
          radius: sec.radius * preset.branch.radius[level + 1],
          level: level + 1,
        });
      }
    } else {
      const leafCount = preset.leaves.count;
      const size = preset.leaves.size;
      for (let k = 0; k < leafCount; k++) {
        const sec = secData[Math.min(secData.length - 1, Math.floor((k / leafCount) * secData.length))];
        const s = size * (1 + rng.value(preset.leaves.sizeVariance, -preset.leaves.sizeVariance));
        const base = leaves.positions.length / 3;
        const corners = [[-s * 0.5, 0, 0], [s * 0.5, 0, 0], [s * 0.5, s, 0], [-s * 0.5, s, 0]];
        for (const [cx, cy, cz] of corners) {
          vTmp.set(cx, cy, cz);
          sec.orientation.transformVector(vTmp, vTmp);
          leaves.positions.push(sec.origin.x + vTmp.x, sec.origin.y + vTmp.y, sec.origin.z + vTmp.z);
          leaves.normals.push(0, 1, 0);
        }
        leaves.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
        leaves.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
  };

  queue.push({
    origin: new Vec3(0, 0, 0),
    orientation: new Quat(),
    length: preset.branch.length[0],
    radius: preset.branch.radius[0],
    level: 0,
  });

  while (queue.length > 0) {
    const task = queue.shift();
    growBranch(task.origin, task.orientation, task.length, task.radius, task.level);
  }

  return { branches, leaves };
}

/**
 * Procedural branch and leaf-card geometry compiler for Firefly Jar.
 */
export class FireflyJarTreeGenerator extends Script {
  static scriptName = 'fireflyJarTreeGenerator';

  compile(preset) {
    return compileTreeData(preset);
  }
}
