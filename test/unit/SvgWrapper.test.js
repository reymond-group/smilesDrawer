import {afterEach, describe, expect, it} from 'vitest';
import {createJSDOM}                     from '../helpers';

import Parser     from '../../src/Parser.js';
import SvgDrawer  from '../../src/SvgDrawer.js';
import SvgWrapper from '../../src/SvgWrapper.js';
import TextHelper from '../../src/TextHelper.ts';

describe('SvgWrapper', () => {
    it('renders SVG without canvas text metrics support', () => {
        const dom = createJSDOM();

        const svg = dom.window.document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttributeNS(null, 'id', 'test-svg');
        dom.window.document.body.appendChild(svg);

        const tree = Parser.parse('N[C@@H](C)C(=O)O');
        const drawer = new SvgDrawer({isomeric: true});

        expect(() => drawer.draw(tree, svg, 'light', false)).not.toThrow();
        expect(drawer.preprocessor.graph.vertices.length).toBeGreaterThan(0);
    });

    it('includes every text part in the viewBox', () => {
        const dom = createJSDOM();

        const svg = dom.window.document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttributeNS(null, 'id', 'test-svg');
        dom.window.document.body.appendChild(svg);

        const tree = Parser.parse('[NH4+]');
        const drawer = new SvgDrawer({isomeric: true});
        drawer.draw(tree, svg, 'light', null);

        const parts = Array.from(svg.querySelectorAll('text tspan'));
        expect(parts.length).toBeGreaterThan(0);

        const vertex = drawer.preprocessor.graph.vertices[0];
        const firstElementWidth = TextHelper.measure(
            vertex.value.element,
            drawer.opts.fontSizeLarge,
            drawer.opts.fontFamily
        ).width;
        const textWidth = parts.reduce((sum, part) =>
            sum + TextHelper.measure(
                part.textContent,
                drawer.opts.fontSizeLarge,
                drawer.opts.fontFamily
            ).width, 0);
        const viewBox = svg.getAttribute('viewBox').split(' ').map(Number);
        const textStart = vertex.position.x - firstElementWidth / 2.0;

        expect(viewBox[0] + viewBox[2]).toBeGreaterThanOrEqual(textStart + textWidth - 0.01);
    });

    it('draws compact nitro groups without a stray positive charge in either direction', () => {
        createJSDOM();
        for (const smiles of ['O=[N+]([O-])c1ccccc1', 'c1ccccc1[N+](=O)[O-]']) {
            const svg = new SvgDrawer().draw(Parser.parse(smiles), null);
            const label = svg.querySelector('text');
            expect(label.textContent).toBe(label.dataset.direction === 'left' ? 'O₂N' : 'NO₂');
        }
    });

    it('keeps the methyl group and C-N bond visible in compact nitromethane', () => {
        createJSDOM();
        for (const smiles of ['C[N+](=O)[O-]', 'O=[N+]([O-])C']) {
            const drawer = new SvgDrawer();
            const svg = drawer.draw(Parser.parse(smiles), null);
            const labels = [...svg.querySelectorAll('text')].map(t => t.textContent);
            expect(labels).toContainEqual(expect.stringMatching(/^(CH₃|H₃C)$/));
            expect(labels).toContainEqual(expect.stringMatching(/^(NO₂|O₂N)$/));
            expect(svg.querySelectorAll('line')).toHaveLength(1);
            // Leave room for both labels when the renderer has no canvas metrics.
            const {bondLength, fontSizeLarge} = drawer.opts;
            expect(svg.viewBox.baseVal.width).toBeGreaterThanOrEqual(bondLength + 3 * TextHelper.pt2px(fontSizeLarge));
        }
    });
});
