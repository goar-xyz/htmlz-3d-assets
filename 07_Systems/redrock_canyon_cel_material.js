import { Script, Color, StandardMaterial, Texture, PIXELFORMAT_RGBA8, FILTER_NEAREST, ADDRESS_CLAMP_TO_EDGE } from 'playcanvas';

/**
 * Cel-shaded stepped toon ramp & value-ladder material helper for PlayCanvas.
 * Generates the 4-band warm/cool toon ramp texture and applies quantized
 * stylized material settings to target render components.
 */
export class RedrockCanyonCelMaterial extends Script {
  static scriptName = 'redrockCanyonCelMaterial';

  /** @attribute */
  posterize = true;

  /** @attribute */
  ladderSteps = 7;

  /** @attribute */
  shadowFloor = 0.10;

  /** @attribute */
  sunDirectionX = -150;

  /** @attribute */
  sunDirectionY = 125;

  /** @attribute */
  sunDirectionZ = 165;

  _rampTexture = null;

  initialize() {
    this._rampTexture = this.createToonRampTexture();
    this.applyToHierarchy(this.entity);
  }

  createToonRampTexture(width = 64) {
    const bands = [
      [0.34, 0x8085a1],
      [0.58, 0xa189a6],
      [0.72, 0xc08a6d],
      [1.00, 0xfff0cf],
    ];
    const data = new Uint8Array(width * 4);
    for (let i = 0; i < width; i++) {
      const t = (i + 0.5) / width;
      const band = bands.find((b) => t <= b[0]) || bands[bands.length - 1];
      const h = band[1];
      data[i * 4] = (h >> 16) & 255;
      data[i * 4 + 1] = (h >> 8) & 255;
      data[i * 4 + 2] = h & 255;
      data[i * 4 + 3] = 255;
    }

    const tex = new Texture(this.app.graphicsDevice, {
      width,
      height: 1,
      format: PIXELFORMAT_RGBA8,
      mipmaps: false,
      minFilter: FILTER_NEAREST,
      magFilter: FILTER_NEAREST,
      addressU: ADDRESS_CLAMP_TO_EDGE,
      addressV: ADDRESS_CLAMP_TO_EDGE,
    });
    const pixels = tex.lock();
    pixels.set(data);
    tex.unlock();
    return tex;
  }

  createStyledMaterial(baseColor = new Color(1, 1, 1), unlit = false) {
    const mat = new StandardMaterial();
    mat.diffuse = baseColor;
    mat.useLighting = !unlit;
    mat.gloss = 0.08;
    mat.metalness = 0.02;
    mat.useMetalness = true;
    mat.update();
    return mat;
  }

  applyToHierarchy(rootEntity) {
    const renders = rootEntity.findComponents('render');
    for (const render of renders) {
      for (const mi of render.meshInstances) {
        const mat = mi.material;
        if (mat && mat instanceof StandardMaterial) {
          mat.gloss = 0.08;
          mat.metalness = 0.02;
          mat.update();
        }
      }
    }
  }

  destroy() {
    if (this._rampTexture) {
      this._rampTexture.destroy();
      this._rampTexture = null;
    }
  }
}
