import {describe, it, expect} from 'vitest';
import {createJSDOM}          from '../helpers';

import TextHelper from '../../src/TextHelper.ts';

describe('TextHelper', () => {
    describe('createCharge', () => {
        it('should return an empty string for no charge', () => {
            expect(TextHelper.createCharge(0)).toEqual('');
        });

        it('should return only signs for single charges', () =>{
            expect(TextHelper.createCharge(+1)).toEqual('+');
            expect(TextHelper.createCharge(-1)).toEqual('-');
        });

        it('should append signs to larger charges', () => {
            expect(TextHelper.createCharge(+2)).toEqual('2+');
            expect(TextHelper.createCharge(-5)).toEqual('5-');
        });
    });

    describe('createCount', () => {
        it('should return an empty string for a count of one', () => {
            expect(TextHelper.createCount(1)).toEqual('');
        });

        it('should return a numeric string for other numbers', () => {
            expect(TextHelper.createCount( 0)).toEqual('0');
            expect(TextHelper.createCount(12)).toEqual('12');
        });
    });

    describe('createUnicodeCharge', () => {
        it('should return an empty string for no charge', () => {
            expect(TextHelper.createUnicodeCharge(0)).toEqual('');
        });

        it('should return only signs for single charges', () =>{
            expect(TextHelper.createUnicodeCharge(+1)).toEqual('⁺');
            expect(TextHelper.createUnicodeCharge(-1)).toEqual('⁻');
        });

        it('should append signs to larger charges', () => {
            expect(TextHelper.createUnicodeCharge(+3)).toEqual('³⁺');
            expect(TextHelper.createUnicodeCharge(-2)).toEqual('²⁻');
        });
    });

    describe('createUnicodeCount', () => {
        it('should return an empty string for a count of one', () => {
            expect(TextHelper.createUnicodeCount(1)).toEqual('');
        });

        it('should return a numeric string for other numbers', () => {
            expect(TextHelper.createUnicodeCount( 0)).toEqual('₀');
            expect(TextHelper.createUnicodeCount(12)).toEqual('₁₂');
        });
    });

    describe('createUnicodeSubscript', () => {
        it('should handle all ten digits', () => {
            expect(TextHelper.createUnicodeSubscript(1234567890)).toEqual('₁₂₃₄₅₆₇₈₉₀');
        });

        it('should not include signs for non-negative numbers', () => {
            expect(TextHelper.createUnicodeSubscript( 0)).toEqual('₀');
            expect(TextHelper.createUnicodeSubscript( 1)).toEqual('₁');
            expect(TextHelper.createUnicodeSubscript(12)).toEqual('₁₂');
        });

        it('should include signs for negative numbers', () => {
            expect(TextHelper.createUnicodeSubscript( -1)).toEqual('₋₁');
            expect(TextHelper.createUnicodeSubscript(-42)).toEqual('₋₄₂');
        });
    });

    describe('createUnicodeSuperscript', () => {
        it('should handle all ten digits', () => {
            expect(TextHelper.createUnicodeSuperscript(1234567890)).toEqual('¹²³⁴⁵⁶⁷⁸⁹⁰');
        });

        it('should not include signs for non-negative numbers', () => {
            expect(TextHelper.createUnicodeSuperscript( 0)).toEqual('⁰');
            expect(TextHelper.createUnicodeSuperscript( 1)).toEqual('¹');
            expect(TextHelper.createUnicodeSuperscript(12)).toEqual('¹²');
        });

        it('should include signs for negative numbers', () => {
            expect(TextHelper.createUnicodeSuperscript( -1)).toEqual('⁻¹');
            expect(TextHelper.createUnicodeSuperscript(-42)).toEqual('⁻⁴²');
        });
    });

    // 72pt = 96px = 1in
    //  3pt =  4px

    describe('pt2px', () => {
        it('should convert point measurements to pixels', () => {
            expect(TextHelper.pt2px( 3)).toEqual( 4);
            expect(TextHelper.pt2px(72)).toEqual(96);
            expect(TextHelper.pt2px( 0)).toEqual( 0);
            expect(TextHelper.pt2px(27)).toEqual(36);
        });
    });

    describe('px2pt', () => {
        it('should convert pixel measurements to points', () => {
            expect(TextHelper.px2pt( 4)).toEqual( 3);
            expect(TextHelper.px2pt(96)).toEqual(72);
            expect(TextHelper.px2pt( 0)).toEqual( 0);
            expect(TextHelper.px2pt(36)).toEqual(27);
        });
    });

    describe('measure', () => {
        it('falls back to estimated text size when canvas is unavailable', () => {
            const dom  = createJSDOM();
            const dims = TextHelper.measure('CH₃', 11, 'Helvetica');

            expect(dims.width).toBeGreaterThan(0);
            expect(dims.height).toBeGreaterThan(0);
        });
    });

    describe('replaceNumbersWithSubscripts', () => {
        it('should replace regular numbers with superscripts', () => {
            expect(TextHelper.replaceNumbersWithSubscripts('4657839201')).toEqual('₄₆₅₇₈₃₉₂₀₁');
        });

        it('should leave other characters unchanged', () => {
            // NOTE: This only replaces numbers, not signs (which may change in the future).
            expect(TextHelper.replaceNumbersWithSubscripts('x² +/- c₀ ≈ √z')).toEqual('x² +/- c₀ ≈ √z');
        });
    });

    describe('replaceNumbersWithSuperscripts', () => {
        it('should replace regular numbers with superscripts', () => {
            expect(TextHelper.replaceNumbersWithSuperscripts('1029384756')).toEqual('¹⁰²⁹³⁸⁴⁷⁵⁶');
        });

        it('should leave other characters unchanged', () => {
            // NOTE: This only replaces numbers, not signs (which may change in the future).
            expect(TextHelper.replaceNumbersWithSuperscripts('x² +/- c₀ ≈ √z')).toEqual('x² +/- c₀ ≈ √z');
        });
    });
});
