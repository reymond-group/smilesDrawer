import {describe, it, expect} from 'vitest';

import Atom    from '../../src/Atom';
import Vertex  from '../../src/Vertex';
import Vector2 from '../../src/Vector2';

describe('Vector2', () => {
    const ID = 42;

    describe('constructor', () => {
        it('should create a vertex with the expected defaults', () => {
            const atom   = new Atom('C');
            const vertex = new Vertex(ID, atom);

            expect(vertex.id).toBe(ID);
            expect(vertex.atom).toBe(atom); // alias!
            expect(vertex.value).toBe(atom);
            expect(vertex.neighbours).toEqual([]);

            expect(vertex.parent).toBe(null);
            expect(vertex.children).toEqual([]);

            expect(vertex.angle).toBe(undefined);
            expect(vertex.positioned).toBe(false);
            expect(vertex.position.x).toBe(0);
            expect(vertex.position.y).toBe(0);
            expect(vertex.previousPosition).toBe(undefined);
            expect(vertex.forcePositioned).toBe(false);
        });

        it('should set up the correct relationships when given a parent vertex', () => {
            const atom1  = new Atom('C');
            const atom2  = new Atom('N');
            const parent = new Vertex(ID + 1, atom1)
            const vertex = new Vertex(ID + 2, atom2, parent);

            expect(vertex.parent).toBe(parent);
            expect(vertex.children).toEqual([]);
            expect(parent.children).toEqual([vertex]);
            expect(parent.parent).toBe(null);

            expect(vertex.neighbours).toEqual([parent]);
            expect(parent.neighbours).toEqual([vertex]);
        });
    });

    describe('isTerminal()', () => {
        it('should return true when the vertex has fewer than two neighbours', () => {
            const vertex = new Vertex(ID, new Atom('O'));
            expect(vertex.isTerminal()).toBe(true);

            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            expect(vertex.isTerminal()).toBe(true);
        });

        it('should return false when the vertex has two or more neighbours', () => {
            const vertex = new Vertex(ID, new Atom('C'));
            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours.push(new Vertex(ID + 2, new Atom('H')));
            expect(vertex.isTerminal()).toBe(false);

            vertex.neighbours.push(new Vertex(ID + 3, new Atom('H')));
            expect(vertex.isTerminal()).toBe(false);

            vertex.neighbours.push(new Vertex(ID + 4, new Atom('H')));
            expect(vertex.isTerminal()).toBe(false);
        });

        it('should always return true when the vertex is a pseudo-element', () => {
            const atom = new Atom('N');
            atom.hasAttachedPseudoElements = true;

            const vertex = new Vertex(ID, atom);
            expect(vertex.isTerminal()).toBe(true);

            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours.push(new Vertex(ID + 2, new Atom('H')));
            vertex.neighbours.push(new Vertex(ID + 3, new Atom('H')));
            expect(vertex.isTerminal()).toBe(true);
        });
    });

    describe('getTextDirection()', () => {
        // NOTE: These are graphics coordinates, not math coordinates!
        // Moving up the screen means going negative along the Y axis.
        const NW = new Vector2(-1, -1);
        const NE = new Vector2(+1, -1);
        const SW = new Vector2(-1, +1);
        const SE = new Vector2(+1, +1);

        it('should default to right for single atoms', () => {
            const vertex = new Vertex(ID, new Atom('He'));
            expect(vertex.getTextDirection()).toBe('right');
        });

        it('should return right when its neighbours are to the left', () => {
            const vertex = new Vertex(ID, new Atom('O'));
            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours.push(new Vertex(ID + 2, new Atom('H')));
            vertex.neighbours[0].position = NW;
            vertex.neighbours[1].position = SW;

            expect(vertex.getTextDirection()).toBe('right');
        });

        it('should return up when its neighbours are below', () => {
            const vertex = new Vertex(ID, new Atom('O'));
            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours.push(new Vertex(ID + 2, new Atom('H')));
            vertex.neighbours[0].position = SW;
            vertex.neighbours[1].position = SE;

            expect(vertex.getTextDirection()).toBe('up');
        });

        it('should return left when its neighbours are to the right', () => {
            const vertex = new Vertex(ID, new Atom('O'));
            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours.push(new Vertex(ID + 2, new Atom('H')));
            vertex.neighbours[0].position = NE;
            vertex.neighbours[1].position = SE;

            expect(vertex.getTextDirection()).toBe('left');
        });

        it('should return down when its neighbours are above', () => {
            const vertex = new Vertex(ID, new Atom('O'));
            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours.push(new Vertex(ID + 2, new Atom('H')));
            vertex.neighbours[0].position = NW;
            vertex.neighbours[1].position = NE;

            expect(vertex.getTextDirection()).toBe('down');
        });

        it('should support limiting the result to horizontal directions', () => {
            const vertex = new Vertex(ID, new Atom('F'));
            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours[0].position = new Vector2(-1, +3);

            expect(vertex.getTextDirection(true)).toBe('right');
        });

        it('should support limiting the result to horizontal directions', () => {
            const vertex = new Vertex(ID, new Atom('Cl'));
            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours[0].position = new Vector2(+1, +3);

            expect(vertex.getTextDirection(true)).toBe('left');
        });

        it('should prefer returning right when onlyHorizontal is set', () => {
            const vertex = new Vertex(ID, new Atom('O'));
            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours.push(new Vertex(ID + 2, new Atom('H')));
            vertex.neighbours[0].position = SW;
            vertex.neighbours[1].position = SE;

            expect(vertex.getTextDirection(true)).toBe('right');
        });

        it('should prefer returning right when onlyHorizontal is set', () => {
            const vertex = new Vertex(ID, new Atom('O'));
            vertex.neighbours.push(new Vertex(ID + 1, new Atom('H')));
            vertex.neighbours.push(new Vertex(ID + 2, new Atom('H')));
            vertex.neighbours[0].position = NW;
            vertex.neighbours[1].position = NE;

            expect(vertex.getTextDirection(true)).toBe('right');
        });
    });
});
