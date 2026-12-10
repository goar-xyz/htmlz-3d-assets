import { Script } from 'playcanvas';

export function detectPhone() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  if (qs?.has('phone')) return qs.get('phone') !== '0';
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (window.matchMedia?.('(pointer: coarse)')?.matches && Math.min(window.innerWidth, window.innerHeight) < 820);
}

export const PHONE = detectPhone();

export const TIER = {
  phone: PHONE,
  dprCap: PHONE ? 1.5 : 2,
  flora: PHONE ? 0.55 : 1.0,
  reflTrees: PHONE ? 0 : 1,
  shadowSize: PHONE ? 1024 : 2048,
  postScale: PHONE ? 0.75 : 1.0,
};

export class BalloonRideTier extends Script {
  static scriptName = 'balloonRideTier';

  initialize() {
    this.tier = { ...TIER };
    this.app.fire('balloon_ride:tier_ready', this.tier);
  }
}
