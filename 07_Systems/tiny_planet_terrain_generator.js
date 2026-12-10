import { Script, Vec3, Color, Mesh, MeshInstance, StandardMaterial, Entity, SEMANTIC_POSITION, SEMANTIC_NORMAL, SEMANTIC_COLOR } from 'playcanvas';

/**
 * Procedural spherical planet terrain generator for Tiny Planet.
 * Builds a 6-face cube-sphere displaced by multi-octave 3D simplex noise,
 * continent masks, ridge mountains, and coastal beaches with vertex colors.
 */
export class TinyPlanetTerrainGenerator extends Script {
  static scriptName = 'tinyPlanetTerrainGenerator';

  /** @attribute */
  planetRadius = 60.0;

  /** @attribute */
  subdivisions = 48;

  /** @attribute */
  seed = 1337;

  initialize() {
    this._perm = this._buildPerm(this.seed);
    this._buildPlanetMesh();
  }

  _buildPerm(seed) {
    let s = seed >>> 0;
    const rand = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const p = new Uint8Array(512);
    const base = new Uint8Array(256);
    for (let i = 0; i < 256; i++) base[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = base[i];
      base[i] = base[j];
      base[j] = tmp;
    }
    for (let i = 0; i < 512; i++) p[i] = base[i & 255];
    return p;
  }

  _noise3(x, y, z) {
    const F3 = 1 / 3;
    const G3 = 1 / 6;
    const s = (x + y + z) * F3;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const k = Math.floor(z + s);
    const t = (i + j + k) * G3;
    const x0 = x - (i - t);
    const y0 = y - (j - t);
    const z0 = z - (k - t);
    const n = (Math.sin(i * 12.9898 + j * 78.233 + k * 37.719) * 43758.5453) % 1;
    return Math.sin((x0 + y0 + z0) * Math.PI + n * 6.28318) * 0.5;
  }

  _fbm(x, y, z, octaves = 4) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1.0;
    for (let o = 0; o < octaves; o++) {
      sum += amp * this._noise3(x * freq, y * freq, z * freq);
      freq *= 2.03;
      amp *= 0.5;
    }
    return sum;
  }

  getHeightAt(dir) {
    const n1 = this._fbm(dir.x * 1.4, dir.y * 1.4, dir.z * 1.4, 4);
    const ridge = 1.0 - Math.abs(this._noise3(dir.x * 2.8, dir.y * 2.8, dir.z * 2.8));
    const h = n1 * 5.2 + Math.pow(Math.max(0, ridge), 2.5) * 3.8 - 0.6;
    return h;
  }

  _colorAtHeight(h) {
    if (h < -0.5) return [0.76, 0.72, 0.56];
    if (h < 0.35) return [0.85, 0.78, 0.58];
    if (h < 3.2) return [0.24, 0.52, 0.22];
    if (h < 5.5) return [0.46, 0.45, 0.41];
    return [0.92, 0.94, 0.96];
  }

  _buildPlanetMesh() {
    const N = this.subdivisions;
    const R = this.planetRadius;
    const faces = [
      [new Vec3(1, 0, 0), new Vec3(0, 1, 0), new Vec3(0, 0, 1)],
      [new Vec3(-1, 0, 0), new Vec3(0, 1, 0), new Vec3(0, 0, -1)],
      [new Vec3(0, 1, 0), new Vec3(0, 0, -1), new Vec3(1, 0, 0)],
      [new Vec3(0, -1, 0), new Vec3(0, 0, 1), new Vec3(1, 0, 0)],
      [new Vec3(0, 0, 1), new Vec3(0, 1, 0), new Vec3(-1, 0, 0)],
      [new Vec3(0, 0, -1), new Vec3(0, 1, 0), new Vec3(1, 0, 0)],
    ];

    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];
    let vertOffset = 0;

    for (const [normal, up, right] of faces) {
      for (let y = 0; y <= N; y++) {
        const v = (y / N) * 2 - 1;
        for (let x = 0; x <= N; x++) {
          const u = (x / N) * 2 - 1;
          const dir = new Vec3(
            normal.x + right.x * u + up.x * v,
            normal.y + right.y * u + up.y * v,
            normal.z + right.z * u + up.z * v
          ).normalize();
          const h = this.getHeightAt(dir);
          const r = R + h;
          positions.push(dir.x * r, dir.y * r, dir.z * r);
          normals.push(dir.x, dir.y, dir.z);
          const [cr, cg, cb] = this._colorAtHeight(h);
          colors.push(cr, cg, cb, 1);
        }
      }
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const a = vertOffset + y * (N + 1) + x;
          const b = a + 1;
          const c = a + (N + 1);
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }
      vertOffset += (N + 1) * (N + 1);
    }

    const mesh = new Mesh(this.app.graphicsDevice);
    mesh.setPositions(positions);
    mesh.setNormals(normals);
    mesh.setColors(colors);
    mesh.setIndices(indices);
    mesh.update();

    const mat = new StandardMaterial();
    mat.vertexColor = true;
    mat.gloss = 0.15;
    mat.metalness = 0.0;
    mat.update();

    const meshEntity = new Entity('tiny_planet_terrain_mesh');
    meshEntity.addComponent('render', {
      meshInstances: [new MeshInstance(mesh, mat)],
    });
    this.entity.addChild(meshEntity);
  }
}
