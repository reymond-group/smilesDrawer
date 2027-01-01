import LRUCache from './LRUCache';

type Dimensions = {
    width:  number
    height: number
};

type SimpleMap<K, V> = {
    get(K):    V | undefined
    set(K, V): SimpleMap<K, V>
};

type MeasurementCache = SimpleMap<string, Dimensions>;

export class NullCache<K, V> implements SimpleMap<K, V> {
    get(_key: K): undefined {
        return undefined;
    }

    set(_key: K, _value: V): SimpleMap<K, V> {
        return this;
    }
}

export class TextMeasurer {
    canvas:    HTMLCanvasElement;
    context:   CanvasRenderingContext2D | null;
    cache:     MeasurementCache;
    calculate: (text: string) => Dimensions;

    constructor(font: string, cache?: MeasurementCache) {
        this.cache = cache || new NullCache();

        let canvas  = undefined;
        let context = undefined;
        if (typeof document !== 'undefined') {
            canvas  = document.createElement('canvas');
            context = canvas.getContext('2d');
        }

        if (context) {
            // The measureText() function can be unreliable at small sizes.
            // So we measure at a standard size, then scale the result.
            context.font         = '16pt ' + font;
            context.textBaseline = 'alphabetic';

            this.calculate = (text: string): Dimensions => {
                const m = context.measureText(text);
                const w = Math.abs(m.actualBoundingBoxLeft)   + Math.abs(m.actualBoundingBoxRight);
                const h = Math.abs(m.actualBoundingBoxAscent) + Math.abs(m.actualBoundingBoxDescent);

                return {
                    width:  w / 16,
                    height: h / 16,
                };
            };
        }
        else {
            // Fallback for environments with no graphics backend.
            // This includes JSDOM, which we use for testing.
            this.calculate = (text: string): Dimensions => {
                let width = 0;

                for (const char of text) {
                    if (char === ' ') {
                        width += 0.35;
                    }
                    else if (/[A-Z]/.test(char)) {
                        width += 0.68;
                    }
                    else if (/[a-z]/.test(char)) {
                        width += 0.56;
                    }
                    else if (/[0-9]/.test(char)) {
                        width += 0.55;
                    }
                    else {
                        width += 0.45;
                    }
                }

                return {
                    // Estimated advances are in em. Return pixels per point, as canvas does.
                    width:  TextHelper.pt2px(width),
                    height: 1.0,
                };
            };
        }
    }

    // Note that size is in pt!
    measure(text: string, size: number): Dimensions {
        let dims = this.cache.get(text);
        if (!dims) {
            dims = this.calculate(text);
            this.cache.set(text, dims);
        }

        return {
            width:  dims.width  * size,
            height: dims.height * size,
        };
    }
}

export default class TextHelper {
    static SUBSCRIPTS   = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉', '₋', '₊'];
    static SUPERSCRIPTS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '⁻', '⁺'];

    static MEASURERS = new Map();

    static createCharge(n: number): string {
        if (n ===  0) return '';
        if (n ===  1) return '+';
        if (n === -1) return '-';
        if (n  >   1) return  n + '+';
        if (n  <  -1) return -n + '-';

        return '';
    }

    static createCount(n: number): string {
        return (n === 1) ? '' : n.toString();
    }

    static createUnicodeCharge(n: number): string {
        if (n ===  0) return '';
        if (n ===  1) return '⁺';
        if (n === -1) return '⁻';
        if (n  >   1) return this.createUnicodeSuperscript(n)  + '⁺';
        if (n  <  -1) return this.createUnicodeSuperscript(-n) + '⁻';

        return '';
    }

    static createUnicodeCount(n: number): string {
        return (n === 1) ? '' : this.createUnicodeSubscript(n);
    }

    static createUnicodeSubscript(n: number): string {
        if (n === 0) {
            return '₀';
        }

        let text = '';
        let temp = Math.abs(n);
        while (temp) {
            text = this.SUBSCRIPTS[temp % 10] + text;
            temp = Math.trunc(temp / 10);
        }

        if (n < 0) {
            text = '₋' + text;
        }

        return text;
    }

    static createUnicodeSuperscript(n: number): string {
        if (n === 0) {
            return '⁰';
        }

        let text = '';
        let temp = Math.abs(n);
        while (temp) {
            text = this.SUPERSCRIPTS[temp % 10] + text;
            temp = Math.trunc(temp / 10);
        }

        if (n < 0) {
            text = '⁻' + text;
        }

        return text;
    }

    static pt2px(pt: number): number {
        return pt * (96 / 72);
    }

    static px2pt(px: number): number {
        return px * (72 / 96);
    }

    static measure(text: string, size: number, font: string): Dimensions {
        let measurer = this.MEASURERS.get(font);
        if (!measurer) {
            measurer = new TextMeasurer(font, new LRUCache());
            this.MEASURERS.set(font, measurer);
        }

        return measurer.measure(text, size);
    }

    static replaceNumbersWithSubscripts(text: string): string {
        return text.replace(/[0-9]/g, x => this.SUBSCRIPTS[parseInt(x)]);
    }

    static replaceNumbersWithSuperscripts(text: string): string {
        return text.replace(/[0-9]/g, x => this.SUPERSCRIPTS[parseInt(x)]);
    }
}
