import {describe, it, expect} from 'vitest';

import Line    from '../../src/Line';
import Vector2 from '../../src/Vector2';

describe('Line', () => {
    describe('constructor', () => {
        it('should take two points', () => {
            const a = new Vector2(1, 2);
            const b = new Vector2(3, 4);

            const line = new Line(a, b);
            expect(line.from).toBe(a);
            expect(line.to).toBe(b);
        });
    });

    describe('clone()', () => {
        it('should copy the original coordinates', () => {
            const a = new Vector2(1, 2);
            const b = new Vector2(3, 4);

            const line = new Line(a, b).clone();
            expect(line.from.x).toBe(1);
            expect(line.from.y).toBe(2);
            expect(line.to.x).toBe(3);
            expect(line.to.y).toBe(4);
        });

        it('should create new vectors', () => {
            const a = new Vector2(1, 2);
            const b = new Vector2(3, 4);

            const line = new Line(a, b).clone();
            expect(line.from).not.toBe(a);
            expect(line.to).not.toBe(b);
        });
    });

    describe('getLength()', () => {
        it('should return the length of the line', () => {
            const a = new Vector2(0, 0);
            const b = new Vector2(3, 4);

            expect(new Line(a, a).getLength()).toBe(0);
            expect(new Line(a, b).getLength()).toBe(5);
        });
    });

    describe('shortenFrom()', () => {
        it('should shorten the line and return itself', () => {
            const a = new Vector2(0, 0);
            const b = new Vector2(9, 0);

            const line   = new Line(a, b)
            const result = line.shortenFrom(2);
            expect(line.from.x).toBe(2);
            expect(line.from.y).toBe(0);
            expect(line.to.x).toBe(9);
            expect(line.to.y).toBe(0);
            expect(result).toBe(line);
        });
    });

    describe('shortenTo()', () => {
        it('should shorten the line and return itself', () => {
            const a = new Vector2(0, 0);
            const b = new Vector2(9, 0);

            const line   = new Line(a, b)
            const result = line.shortenTo(2);

            expect(line.from.x).toBe(0);
            expect(line.from.y).toBe(0);
            expect(line.to.x).toBe(7);
            expect(line.to.y).toBe(0);
            expect(result).toBe(line);
        });
    });

    describe('shorten()', () => {
        it('should shorten the line and return itself', () => {
            const a = new Vector2(0, 0);
            const b = new Vector2(9, 0);

            const line   = new Line(a, b)
            const result = line.shorten(2);

            expect(line.from.x).toBe(1);
            expect(line.from.y).toBe(0);
            expect(line.to.x).toBe(8);
            expect(line.to.y).toBe(0);
            expect(result).toBe(line);
        });
    });

    describe('translate()', () => {
        it('should move the line and return itself', () => {
            const a = new Vector2(1, 2);
            const b = new Vector2(3, 4);

            const line   = new Line(a, b)
            const result = line.translate(10, 20);

            expect(line.from.x).toBe(11);
            expect(line.from.y).toBe(22);
            expect(line.to.x).toBe(13);
            expect(line.to.y).toBe(24);
            expect(result).toBe(line);
        });
    });
});
