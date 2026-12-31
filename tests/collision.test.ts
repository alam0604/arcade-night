import { describe, expect, it } from 'vitest';
import { boxHit, circleHit, circleRect, collideDiscs } from '../src/engine/collision';

describe('collision helpers', () => {
  it('detects overlapping boxes and ignores touching edges', () => {
    expect(boxHit(0, 0, 5, 5, 9, 0, 5, 5)).toBe(true);
    expect(boxHit(0, 0, 5, 5, 10, 0, 5, 5)).toBe(false);
  });
  it('detects circles', () => { expect(circleHit(0, 0, 5, 9, 0, 5)).toBe(true); expect(circleHit(0, 0, 5, 10.1, 0, 5)).toBe(false); });
  it('returns the face normal when a ball meets a brick', () => {
    expect(circleRect(50, 28, 5, 0, 0, 100, 25)).toMatchObject({ nx: 0, ny: 1, depth: 2 });
    expect(circleRect(50, 31, 5, 0, 0, 100, 25)).toBeNull();
  });
  it('gives a diagonal normal at corners', () => { const c = circleRect(103, 28, 5, 0, 0, 100, 25)!; expect(c.nx).toBeCloseTo(Math.SQRT1_2); expect(c.ny).toBeCloseTo(Math.SQRT1_2); });
  it('pushes a ball out even when its centre is inside', () => { expect(circleRect(50, 24, 5, 0, 0, 100, 25)).toMatchObject({ nx: 0, ny: 1 }); });
  it('conserves momentum between discs and transfers speed head-on', () => {
    const a = { x: 0, y: 0, vx: 100, vy: 0, r: 10, m: 1 }, b = { x: 19, y: 0, vx: 0, vy: 0, r: 10, m: 1 };
    expect(collideDiscs(a, b, 1)).toBe(100); expect(a.vx).toBeCloseTo(0); expect(b.vx).toBeCloseTo(100); expect(b.x - a.x).toBeCloseTo(20);
  });
  it('does not pull separating discs back together', () => { const a = { x: 0, y: 0, vx: -10, vy: 0, r: 10, m: 1 }, b = { x: 19, y: 0, vx: 10, vy: 0, r: 10, m: 1 }; expect(collideDiscs(a, b, 1)).toBe(0); expect(b.vx).toBe(10); });
});
