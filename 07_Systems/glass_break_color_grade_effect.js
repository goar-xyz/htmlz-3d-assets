import { Script } from 'playcanvas';

/**
 * Golden-hour color grading parameters (warm highlights, cool shadows, contrast & vignette).
 */
export class GlassBreakColorGradeEffect extends Script {
  static scriptName = 'glassBreakColorGradeEffect';

  exposure = 1.08;
  contrast = 1.06;
  saturation = 1.08;
  vignetteStrength = 0.28;
  warmHighlight = [1.04, 0.99, 0.92];
  coolShadow = [0.94, 0.97, 1.03];
}
