import { Script, Mesh, createMesh, calculateNormals, StandardMaterial, Color, Entity } from 'playcanvas';

export function createColoredBoxEntity(device, name, w, h, d, hexColor) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;
  const positions = [
    -hw, -hh, hd, hw, -hh, hd, hw, hh, hd, -hw, hh, hd,
    hw, -hh, -hd, -hw, -hh, -hd, -hw, hh, -hd, hw, hh, -hd,
    -hw, hh, hd, hw, hh, hd, hw, hh, -hd, -hw, hh, -hd,
    -hw, -hh, -hd, hw, -hh, -hd, hw, -hh, hd, -hw, -hh, hd,
    hw, -hh, hd, hw, -hh, -hd, hw, hh, -hd, hw, hh, hd,
    -hw, -hh, -hd, -hw, -hh, hd, -hw, hh, hd, -hw, hh, -hd,
  ];
  const indices = [
    0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7,
    8, 9, 10, 8, 10, 11, 12, 13, 14, 12, 14, 15,
    16, 17, 18, 16, 18, 19, 20, 21, 22, 20, 22, 23,
  ];
  const normals = calculateNormals(positions, indices);
  const mesh = createMesh(device, positions, { normals, indices });
  const mat = new StandardMaterial();
  mat.diffuse = new Color().fromString(hexColor);
  mat.update();

  const entity = new Entity(name);
  entity.addComponent('render', { type: 'asset', meshInstances: [] });
  return { entity, mesh, material: mat };
}

export class BalloonRideGeo extends Script {
  static scriptName = 'balloonRideGeo';

  initialize() {
    this.app.fire('balloon_ride:geo_ready');
  }
}
