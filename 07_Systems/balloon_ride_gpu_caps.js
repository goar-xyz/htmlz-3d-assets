import { Script } from 'playcanvas';

export function probeGpu(device) {
  if (!device) return { maxTextureSize: 4096, maxAnisotropy: 4, isWebGPU: false, isWebGL2: false };
  return {
    maxTextureSize: device.maxTextureSize || 4096,
    maxAnisotropy: device.maxAnisotropy || 4,
    isWebGPU: Boolean(device.isWebGPU),
    isWebGL2: Boolean(device.isWebGL2),
  };
}

export class BalloonRideGpuCaps extends Script {
  static scriptName = 'balloonRideGpuCaps';

  initialize() {
    this.caps = probeGpu(this.app.graphicsDevice);
    this.app.fire('balloon_ride:gpu_caps', this.caps);
  }
}
