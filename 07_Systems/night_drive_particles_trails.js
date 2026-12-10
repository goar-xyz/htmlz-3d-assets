import {
  Script,
  Mesh,
  MeshInstance,
  VertexFormat,
  VertexBuffer,
  SEMANTIC_POSITION,
  SEMANTIC_COLOR,
  TYPE_FLOAT32,
  PRIMITIVE_POINTS,
  PRIMITIVE_TRIANGLES,
  StandardMaterial,
  BLEND_NORMAL,
  Color,
  Vec3,
} from 'playcanvas';

export class NightDriveParticlesTrails extends Script {
  static scriptName = 'nightDriveParticlesTrails';

  maxParticles = 240;
  maxTrailSegs = 90;

  initialize() {
    const dev = this.app.graphicsDevice;

    // Pooled particle state
    this.particles = [];
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 1,
        r: 0.7, g: 0.7, b: 0.7, a: 0,
      });
    }
    this._pCursor = 0;

    // Dynamic VertexBuffer for particles
    const pFormat = new VertexFormat(dev, [
      { semantic: SEMANTIC_POSITION, components: 3, type: TYPE_FLOAT32 },
      { semantic: SEMANTIC_COLOR, components: 4, type: TYPE_FLOAT32 },
    ]);
    this._pVb = new VertexBuffer(dev, pFormat, this.maxParticles, { usage: 2 }); // BUFFER_DYNAMIC
    this._pData = new Float32Array(this.maxParticles * 7);

    const pMesh = new Mesh(dev);
    pMesh.vertexBuffer = this._pVb;
    pMesh.primitive[0].type = PRIMITIVE_POINTS;
    pMesh.primitive[0].base = 0;
    pMesh.primitive[0].count = this.maxParticles;
    pMesh.primitive[0].indexed = false;

    const pMat = new StandardMaterial();
    pMat.useLighting = false;
    pMat.emissive = new Color(1, 1, 1);
    pMat.emissiveVertexColor = true;
    pMat.diffuseVertexColor = true;
    pMat.blendType = BLEND_NORMAL;
    pMat.depthWrite = false;
    pMat.update();

    this._pInstance = new MeshInstance(pMesh, pMat);

    // Tyre skid trail ribbon state (2 tracks: rear-left, rear-right)
    this._trailVertices = this.maxTrailSegs * 4;
    this._tVb = new VertexBuffer(dev, pFormat, this._trailVertices, { usage: 2 });
    this._tData = new Float32Array(this._trailVertices * 7);
    this._trailPts = [];

    const tMesh = new Mesh(dev);
    tMesh.vertexBuffer = this._tVb;
    tMesh.primitive[0].type = PRIMITIVE_TRIANGLES;
    tMesh.primitive[0].base = 0;
    tMesh.primitive[0].count = 0;
    tMesh.primitive[0].indexed = false;

    const tMat = new StandardMaterial();
    tMat.useLighting = false;
    tMat.diffuse = new Color(0.05, 0.05, 0.06);
    tMat.diffuseVertexColor = true;
    tMat.blendType = BLEND_NORMAL;
    tMat.depthWrite = false;
    tMat.cull = 0; // CULLFACE_NONE
    tMat.update();

    this._tInstance = new MeshInstance(tMesh, tMat);
    this._tMesh = tMesh;

    if (this.entity.render) {
      this.entity.render.meshInstances = [this._pInstance, this._tInstance];
    }

    this._onTelemetry = (tel) => {
      if (!tel || !tel.screech || tel.screech < 0.2) return;
      const pos = this.entity.getPosition();
      const fwd = this.entity.forward;
      const right = this.entity.right;
      this.emit(
        pos.x - fwd.x * 1.4, pos.y + 0.15, pos.z - fwd.z * 1.4,
        (Math.random() - 0.5) * 1.2, 0.6 + Math.random() * 0.8, (Math.random() - 0.5) * 1.2,
        0.55, 0.72, 0.72, 0.74
      );
      this.pushTrail(pos.clone().addScaled(right, -0.82), right, tel.screech);
    };
    this.app.on('car:telemetry', this._onTelemetry, this);
  }

  emit(x, y, z, vx, vy, vz, life = 0.6, r = 0.8, g = 0.8, b = 0.8) {
    const p = this.particles[this._pCursor];
    this._pCursor = (this._pCursor + 1) % this.maxParticles;
    p.active = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.life = life; p.maxLife = life;
    p.r = r; p.g = g; p.b = b; p.a = 0.85;
  }

  pushTrail(pos, rightVec, strength = 1) {
    this._trailPts.push({
      x: pos.x, y: pos.y + 0.03, z: pos.z,
      rx: rightVec.x * 0.14, rz: rightVec.z * 0.14,
      alpha: Math.min(0.65, strength * 0.65),
    });
    if (this._trailPts.length > this.maxTrailSegs) {
      this._trailPts.shift();
    }
  }

  trailReset() {
    this._trailPts.length = 0;
    this._tMesh.primitive[0].count = 0;
  }

  update(dt) {
    const stepDt = Math.min(dt, 0.05);
    const data = this._pData;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      const off = i * 7;
      if (!p.active) {
        data[off + 6] = 0;
        continue;
      }
      p.life -= stepDt;
      if (p.life <= 0) {
        p.active = false;
        data[off + 6] = 0;
        continue;
      }
      p.x += p.vx * stepDt;
      p.y += p.vy * stepDt;
      p.z += p.vz * stepDt;
      p.vy += 0.4 * stepDt;

      const t = p.life / p.maxLife;
      data[off] = p.x;
      data[off + 1] = p.y;
      data[off + 2] = p.z;
      data[off + 3] = p.r;
      data[off + 4] = p.g;
      data[off + 5] = p.b;
      data[off + 6] = p.a * t;
    }
    this._pVb.setData(data.buffer);

    // Fade & rebuild trail quad strip
    const pts = this._trailPts;
    for (let i = pts.length - 1; i >= 0; i--) {
      pts[i].alpha -= stepDt * 0.12;
      if (pts[i].alpha <= 0.01) pts.splice(i, 1);
    }
    let vertCount = 0;
    const tData = this._tData;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const pushV = (x, y, z, al) => {
        const o = vertCount * 7;
        tData[o] = x; tData[o + 1] = y; tData[o + 2] = z;
        tData[o + 3] = 0.05; tData[o + 4] = 0.05; tData[o + 5] = 0.06; tData[o + 6] = al;
        vertCount++;
      };
      pushV(a.x - a.rx, a.y, a.z - a.rz, a.alpha);
      pushV(a.x + a.rx, a.y, a.z + a.rz, a.alpha);
      pushV(b.x - b.rx, b.y, b.z - b.rz, b.alpha);
      pushV(a.x + a.rx, a.y, a.z + a.rz, a.alpha);
      pushV(b.x + b.rx, b.y, b.z + b.rz, b.alpha);
      pushV(b.x - b.rx, b.y, b.z - b.rz, b.alpha);
    }
    this._tVb.setData(tData.buffer);
    this._tMesh.primitive[0].count = vertCount;
  }

  destroy() {
    this.app.off('car:telemetry', this._onTelemetry, this);
    this._pVb?.destroy();
    this._tVb?.destroy();
  }
}
