import { describe, expect, it } from 'vitest';
import { quaternionForFace } from '@/models/dice';

describe('範囲外の目', () => {
  it('7 以上や 0 でも例外を出さない (3D 表示が止まらない)', () => {
    expect(() => quaternionForFace(8)).not.toThrow();
    expect(() => quaternionForFace(0)).not.toThrow();
  });
});
