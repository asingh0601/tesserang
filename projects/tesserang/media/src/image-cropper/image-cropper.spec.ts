import {
  TngCropRect,
  tngClampCenter,
  tngConstrainRect,
  tngFitAspect,
  tngFitScale,
  tngInitialBox,
  tngLimitSide,
  tngMaxScaleForMin,
  tngMinScale,
  tngOutputSize,
  tngRectInStage,
  tngRectInsideImage,
  tngResizeRect,
  tngRotatedBounds,
  tngSeedRect,
  tngSlideRect,
} from './image-cropper-math';

describe('rotation and fit', () => {
  it('computes rotated bounds and the fit scale', () => {
    expect(tngRotatedBounds(400, 200, 0)).toEqual({ w: 400, h: 200 });
    const b90 = tngRotatedBounds(400, 200, 90);
    expect(b90.w).toBeCloseTo(200);
    expect(b90.h).toBeCloseTo(400);
    const b45 = tngRotatedBounds(100, 100, 45);
    expect(b45.w).toBeCloseTo(141.42, 1);
    expect(tngFitScale(800, 400, 400, 200, 0)).toBe(2);
    expect(tngFitScale(800, 400, 400, 200, 90)).toBeCloseTo(1);
  });
});

describe('crop box bounds with rotation', () => {
  const iw = 400;
  const ih = 200;
  const box: TngCropRect = { x: 300, y: 150, w: 200, h: 100 };

  it('knows when the box is inside the image', () => {
    expect(tngRectInsideImage(box, { x: 400, y: 200 }, 1, 0, iw, ih)).toBe(true);
    expect(tngRectInsideImage({ ...box, x: 250 }, { x: 400, y: 200 }, 1, 0, iw, ih)).toBe(true);
    expect(tngRectInsideImage({ ...box, x: 100 }, { x: 400, y: 200 }, 1, 0, iw, ih)).toBe(false);
  });

  it('needs more scale once the picture is rotated', () => {
    expect(tngMinScale(box, 0, iw, ih)).toBeCloseTo(0.5);
    expect(tngMinScale(box, 90, iw, ih)).toBeCloseTo(1.0, 5); // 200 high box in a 200 wide rotated image
    expect(tngMinScale(box, 15, iw, ih)).toBeGreaterThan(tngMinScale(box, 0, iw, ih));
  });

  it('clamps the picture centre so the box stays covered', () => {
    const c = tngClampCenter(box, { x: 700, y: 200 }, 1, 0, iw, ih);
    expect(tngRectInsideImage(box, c, 1, 0, iw, ih)).toBe(true);
    expect(c.x).toBeCloseTo(500, 5); // box left 300 + image half width 200 is the right-most centre
  });

  it('keeps a rotated image covering the box after the clamp', () => {
    const scale = tngMinScale(box, 20, iw, ih) * 1.05;
    const c = tngClampCenter(box, { x: 100, y: 500 }, scale, 20, iw, ih);
    expect(tngRectInsideImage(box, c, scale, 20, iw, ih)).toBe(true);
  });
});

describe('moving and resizing the box', () => {
  const stage = { w: 400, h: 300 };
  const inStage = (r: TngCropRect) => tngRectInStage(r, stage.w, stage.h);

  it('slides along a wall instead of stopping', () => {
    const r = tngSlideRect({ x: 300, y: 100, w: 80, h: 80 }, 100, 50, inStage);
    expect(r.x + r.w).toBeCloseTo(400, 1);
    expect(r.y).toBeCloseTo(150, 1);
  });

  it('resizes from a corner and keeps the opposite corner', () => {
    const r = tngResizeRect({ x: 100, y: 100, w: 100, h: 100 }, 'se', 50, 20, null);
    expect(r).toEqual({ x: 100, y: 100, w: 150, h: 120 });
    const nw = tngResizeRect({ x: 100, y: 100, w: 100, h: 100 }, 'nw', -20, -30, null);
    expect(nw).toEqual({ x: 80, y: 70, w: 120, h: 130 });
  });

  it('locks the aspect ratio from a corner and from an edge', () => {
    const corner = tngResizeRect({ x: 100, y: 100, w: 160, h: 90 }, 'se', 40, 5, 16 / 9);
    expect(corner.w / corner.h).toBeCloseTo(16 / 9, 5);
    expect(corner.x).toBe(100);
    expect(corner.y).toBe(100);
    const edge = tngResizeRect({ x: 100, y: 100, w: 160, h: 90 }, 'e', 32, 0, 16 / 9);
    expect(edge.w).toBe(192);
    expect(edge.w / edge.h).toBeCloseTo(16 / 9, 5);
    expect(edge.y + edge.h / 2).toBeCloseTo(145, 5);
  });

  it('respects the minimum size', () => {
    const r = tngResizeRect({ x: 100, y: 100, w: 100, h: 100 }, 'se', -500, -500, null, 24, 24);
    expect(r.w).toBe(24);
    expect(r.h).toBe(24);
    const a = tngResizeRect({ x: 100, y: 100, w: 100, h: 100 }, 'se', -500, -500, 2, 24, 24);
    expect(a.h).toBeGreaterThanOrEqual(24);
    expect(a.w / a.h).toBeCloseTo(2, 5);
  });

  it('stops a resize at the bounds and keeps the ratio', () => {
    const start: TngCropRect = { x: 100, y: 100, w: 100, h: 100 };
    const next = tngResizeRect(start, 'se', 600, 600, 1);
    const out = tngConstrainRect(start, next, inStage);
    expect(inStage(out)).toBe(true);
    expect(out.w).toBeCloseTo(out.h, 3);
    expect(out.y + out.h).toBeCloseTo(300, 0);
  });

  it('fits an aspect inside a rectangle and builds the first box', () => {
    const r = tngFitAspect({ x: 0, y: 0, w: 400, h: 300 }, 1);
    expect(r).toEqual({ x: 50, y: 0, w: 300, h: 300 });
    const box = tngInitialBox({ x: 0, y: 0, w: 400, h: 300 }, null);
    expect([box.x, box.y, box.w, box.h].map((v) => Math.round(v))).toEqual([40, 30, 320, 240]);
    const sq = tngInitialBox({ x: 0, y: 0, w: 400, h: 300 }, 1);
    expect(sq.w).toBeCloseTo(sq.h);
    const seed = tngSeedRect({ x: 10, y: 10 }, 2, 4);
    expect(seed.w / seed.h).toBeCloseTo(2);
  });
});

describe('output size', () => {
  it('keeps the natural size without limits', () => {
    expect(tngOutputSize(640.4, 479.6)).toEqual({ width: 640, height: 480 });
  });

  it('scales down to the maximum and keeps the ratio', () => {
    expect(tngOutputSize(2000, 1000, { maxWidth: 500 })).toEqual({ width: 500, height: 250 });
    expect(tngOutputSize(2000, 1000, { maxWidth: 1000, maxHeight: 100 })).toEqual({ width: 200, height: 100 });
  });

  it('scales up to the minimum, and the maximum wins a conflict', () => {
    expect(tngOutputSize(100, 50, { minWidth: 200 })).toEqual({ width: 200, height: 100 });
    expect(tngOutputSize(100, 50, { minWidth: 400, maxWidth: 300 })).toEqual({ width: 300, height: 150 });
  });

  it('ignores zero, negative and NaN limits instead of producing a 1 px picture', () => {
    expect(tngOutputSize(800, 400, { maxWidth: -10 })).toEqual({ width: 800, height: 400 });
    expect(tngOutputSize(800, 400, { maxWidth: 0, maxHeight: NaN })).toEqual({ width: 800, height: 400 });
    expect(tngOutputSize(800, 400, { minWidth: -5 })).toEqual({ width: 800, height: 400 });
  });

  it('applies the hard cap', () => {
    expect(tngOutputSize(20000, 10000)).toEqual({ width: 8192, height: 4096 });
    expect(tngOutputSize(0.2, 0.2)).toEqual({ width: 1, height: 1 });
  });

  it('limits the longest side of a source and the zoom for a minimum size', () => {
    expect(tngLimitSide(16000, 8000, 8192)).toEqual({ width: 8192, height: 4096, scale: 0.512 });
    expect(tngLimitSide(100, 50, 8192).scale).toBe(1);
    expect(tngMaxScaleForMin(200, 100, 100, 100)).toBe(1);
    expect(tngMaxScaleForMin(200, 100, 0, 0)).toBe(Infinity);
  });
});
