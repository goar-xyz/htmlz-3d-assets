// Core shared utilities for modular Three.js r128 procedural assets
export const PI = Math.PI;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rand = (a, b) => a + Math.random() * (b - a);
export const randI = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const sRGB = (THREE, hex) => new THREE.Color(hex).convertSRGBToLinear();

export function linearizeMats(dict) {
  for (const k in dict) {
    const m = dict[k];
    if (m && m.color && m.color.convertSRGBToLinear) m.color.convertSRGBToLinear();
    if (m && m.emissive && m.emissive.convertSRGBToLinear) m.emissive.convertSRGBToLinear();
  }
}

export function mergeGeoms(THREE, list) {
  const pos = [], norm = [], uv = [], idx = [];
  let vOff = 0;
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      norm.push(n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0);
      uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      idx.push(vOff + i);
    }
    vOff += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}

export function cvs(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

export function finishTex(THREE, c, rep, srgb = true, maxAniso = 8) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (rep) t.repeat.set(rep[0], rep[1]);
  t.anisotropy = maxAniso;
  if (srgb !== false) t.encoding = THREE.sRGBEncoding;
  return t;
}

export function grain(ctx, size, amt) {
  const img = ctx.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amt;
    d[i] = clamp(d[i] + n, 0, 255);
    d[i + 1] = clamp(d[i + 1] + n, 0, 255);
    d[i + 2] = clamp(d[i + 2] + n, 0, 255);
  }
  ctx.putImageData(img, 0, 0);
}

export function splotches(ctx, size, n, colors, rMin, rMax, alpha) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = rand(rMin, rMax);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = pick(colors);
    g.addColorStop(0, `rgba(${col},${alpha})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
}

export function part(THREE, parent, geo, mat, x, y, z, rx, ry, rz, sx, sy, sz) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  m.rotation.set(rx || 0, ry || 0, rz || 0);
  if (sx !== undefined) m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
  parent.add(m);
  return m;
}

export const B = (THREE, w, h, d) => new THREE.BoxGeometry(w, h, d);
export const CYL = (THREE, r1, r2, h, s) => new THREE.CylinderGeometry(r1, r2, h, s || 10);
export const CYLZ = (THREE, r1, r2, h, s) => { const g = CYL(THREE, r1, r2, h, s); g.rotateX(PI / 2); return g; };
export const TUBEZ = (THREE, r, h, s) => { const g = new THREE.CylinderGeometry(r, r, h, s || 16, 1, true); g.rotateX(PI / 2); return g; };
