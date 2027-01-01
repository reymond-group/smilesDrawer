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

    it('keeps the leftmost H of CCO inside the SVG without canvas metrics', () => {
        createJSDOM();
        const drawer = new SvgDrawer();
        const svg = drawer.draw(Parser.parse('CCO'), null);
        const label = svg.querySelector('text.element');
        expect(label.textContent).toBe('HO');

        // In Arial, H and O together span 1.5 em to the left of the end anchor.
        const anchor = parseFloat(label.parentNode.style.transform.split('(')[1]);
        const width = 1.5 * TextHelper.pt2px(drawer.opts.fontSizeLarge);
        expect(svg.viewBox.baseVal.x).toBeLessThanOrEqual(anchor - width);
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
});
