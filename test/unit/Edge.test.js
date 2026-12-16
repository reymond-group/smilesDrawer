import {describe, it, expect} from 'vitest';
import Edge from '../../src/Edge';

describe('Edge', () => {
    const ID = 42;

    describe('constructor', () => {
        it('should store source and target ids', () => {
            const edge = new Edge(ID, 0, 1);
            expect(edge.sourceId).toBe(0);
            expect(edge.targetId).toBe(1);
        });

        it('should accept custom bond type', () => {
            const edge = new Edge(ID, 0, 1, '=');
            expect(edge.bondType).toBe('=');
            expect(edge.weight).toBe(2);
        });

        it('should default to a single bond', () => {
            const edge = new Edge(ID, 0, 1);
            expect(edge.bondType).toBe('-');
            expect(edge.weight).toBe(1);
        });
    });

    describe('setBondType', () => {
        it('should set single bond', () => {
            const edge = new Edge(ID, 0, 1);
            edge.setBondType('-');
            expect(edge.bondType).toBe('-');
            expect(edge.weight).toBe(1);
        });

        it('should set double bond', () => {
            const edge = new Edge(ID, 0, 1);
            edge.setBondType('=');
            expect(edge.bondType).toBe('=');
            expect(edge.weight).toBe(2);
        });

        it('should set triple bond', () => {
            const edge = new Edge(ID, 0, 1);
            edge.setBondType('#');
            expect(edge.bondType).toBe('#');
            expect(edge.weight).toBe(3);
        });

        it('should set dot bond (weight 0)', () => {
            const edge = new Edge(ID, 0, 1);
            edge.setBondType('.');
            expect(edge.bondType).toBe('.');
            expect(edge.weight).toBe(0);
        });
    });

    describe('bonds map', () => {
        it('should have all expected bond types', () => {
            expect(Edge.WEIGHTS.get('.')).toBe(0);
            expect(Edge.WEIGHTS.get('-')).toBe(1);
            expect(Edge.WEIGHTS.get('/')).toBe(1);
            expect(Edge.WEIGHTS.get('\\')).toBe(1);
            expect(Edge.WEIGHTS.get('=')).toBe(2);
            expect(Edge.WEIGHTS.get('#')).toBe(3);
            expect(Edge.WEIGHTS.get('$')).toBe(4);
        });
    });
});
