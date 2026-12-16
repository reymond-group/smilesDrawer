import {describe, it, expect} from 'vitest';
import MathHelper from '../../src/MathHelper.js';

function toDeg(rad) {
    return rad / Math.PI * 180;
}

describe('MathHelper', () => {
    describe('round', () => {
        it('should round to given decimals', () => {
            expect(MathHelper.round(3.14159, 2)).toBe(3.14);
            expect(MathHelper.round(3.14159, 4)).toBe(3.1416);
        });

        it('should round to nearest integer when decimals is 0 or falsy', () => {
            expect(MathHelper.round(3.7)).toBe(4);
            expect(MathHelper.round(3.2)).toBe(3);
        });
    });

    describe('polygon geometry', () => {
        it('innerAngle of equilateral triangle = 60 deg', () => {
            expect(toDeg(MathHelper.innerAngle(3))).toBeCloseTo(60);
        });

        it('innerAngle of square = 90 deg', () => {
            expect(toDeg(MathHelper.innerAngle(4))).toBeCloseTo(90);
        });

        it('innerAngle of hexagon = 120 deg', () => {
            expect(toDeg(MathHelper.innerAngle(6))).toBeCloseTo(120);
        });

        it('centralAngle of hexagon = 60 deg', () => {
            expect(toDeg(MathHelper.centralAngle(6))).toBeCloseTo(60);
        });

        it('polyCircumradius for unit-side hexagon', () => {
            // For a regular hexagon with side 1, circumradius = 1
            expect(MathHelper.polyCircumradius(1, 6)).toBeCloseTo(1);
        });
    });

    describe('meanAngle', () => {
        it('should return 0 for [0]', () => {
            expect(MathHelper.meanAngle([0])).toBeCloseTo(0);
        });

        it('should handle opposite angles wrapping', () => {
            // Mean of 0 and PI should be PI/2
            expect(MathHelper.meanAngle([0, Math.PI / 2])).toBeCloseTo(Math.PI / 4);
        });
    });

    describe('parityOfPermutation', () => {
        it('identity permutation has parity 1 (even)', () => {
            expect(MathHelper.parityOfPermutation([0, 1, 2])).toBe(1);
        });

        it('single swap has parity -1 (odd)', () => {
            expect(MathHelper.parityOfPermutation([1, 0, 2])).toBe(-1);
        });

        it('cyclic permutation of length 3 has parity 1 (even)', () => {
            expect(MathHelper.parityOfPermutation([1, 2, 0])).toBe(1);
        });
    });
});
