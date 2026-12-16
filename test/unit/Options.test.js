import {describe, it, expect} from 'vitest';

import Options from '../../src/Options';

describe('Line', () => {
    describe('clone()', () => {
        it('should copy objects', () => {
            const obj  = {a: 1, b: 2};
            const copy = Options.clone(obj);

            expect(copy).not.toBe(obj);
            expect(copy).toEqual(obj);
        });

        it('should make a deep copy', () => {
            const obj  = {a: {b: {c: 42}}};
            const copy = Options.clone(obj);

            expect(copy).not.toBe(obj);
            expect(copy).toEqual(obj);

            expect(copy.a).not.toBe(obj.a);
            expect(copy.a).toEqual(obj.a);

            expect(copy.a.b).not.toBe(obj.a.b);
            expect(copy.a.b).toEqual(obj.a.b);
        });

        // NOTE: This may change in the future.
        it('should make shallow copies of non-objects', () => {
            const obj  = {a: [1, 1, 2, 3, 5, 8, 13]};
            const copy = Options.clone(obj);

            expect(copy).toEqual(obj);
            expect(copy.a).toBe(obj.a);
        });
    });

    describe('extend()', () => {
        it('should merge values from two objects', () => {
            const result = Options.extend({a: 1, b: 2}, {b: 3});
            expect(result).toEqual({a: 1, b: 3});
        });

        it('should accept multiple options objects', () => {
            const result = Options.extend({a: 1, b: 2}, {b: 3}, {a: 4, b: 5}, {b: 6});
            expect(result).toEqual({a: 4, b: 6});
        });

        it('should perform a deep merge', () => {
            const result = Options.extend({a: {b: 1, c: 2}}, {a: {c: 77}});
            expect(result).toEqual({a: {b: 1, c: 77}});
        });

        it('should ignore null and undefined arguments', () => {
            const result = Options.extend({a: 1, b: 2}, null, {a: 4}, undefined, {b: 6});
            expect(result).toEqual({a: 4, b: 6});
        });

        it('should return a new object', () => {
            const original = {a: 1, b: 2, c: 3};
            const options  = {b: 4};
            const result   = Options.extend(original, options);

            expect(result).toEqual({a: 1, b: 4, c: 3});
            expect(result).not.toBe(original);
            expect(result).not.toBe(options);
        });

        it('should leave its arguments unchanged', () => {
            const original = {a: 1, b: 2, c: 3};
            const options  = {b: 4};
            Options.extend(original, options);

            expect(original).toEqual({a: 1, b: 2, c: 3});
            expect(options).toEqual({b: 4});
        });
    });

    describe('merge()', () => {
        it('should merge values into an object', () => {
            const obj    = {a: 1, b: 2};
            const result = Options.merge(obj, {b: 3});

            expect(obj).toEqual({a: 1, b: 3});
            expect(result).toBe(undefined);
        });

        it('should perform a deep in-place merge', () => {
            const sub = {b: 80, c: 70}
            const obj = {a: sub};
            Options.merge(obj, {a: {c: 65}});

            expect(obj).toEqual({a: {b: 80, c: 65}});
            expect(obj.a).toBe(sub);
        });

        it('should clone new sub-objects from the options object', () => {
            const obj    = {a: 42};
            const sub    = {b: 108};
            const opts   = {a: sub};
            Options.merge(obj, opts);

            expect(obj).toEqual({a: {b: 108}});
            expect(sub).toEqual({b: 108});
            expect(obj.a).not.toBe(sub);
        });
    });
});
