import Graph     from './Graph';
import SvgDrawer from './SvgDrawer';

/**
 * A drawer class that can only draw to HTML canvases.
 *
 * This class creates an SVG, draws a molecule to that SVG,
 * then copies the result to an HTML canvas.
 *
 * @property svgDrawer - The SvgDrawer that does the real work.
 */
export default class Drawer {
    svgDrawer: SvgDrawer;

    /**
     * The constructor for the Drawer class.
     *
     * @param options - An object containing custom values for different options. It is merged with the default options.
     */
    // TODO: Change this to MoleculeOptions once we have the full type.
    constructor(options: object = {}) {
        this.svgDrawer = new SvgDrawer(options);
    }

    /**
     * Draws the parsed smiles data to a canvas element.
     *
     * @param data           - The tree returned by the smiles parser.
     * @param target         - The id of the HTML canvas element the structure is drawn to - or the element itself.
     * @param themeName      - The name of the theme to use.
     * @param infoOnly       - Only output info on the molecule without drawing anything to the canvas.
     * @param highlightAtoms - An old way of drawing non-blurred atom highlights. Undocumented!
     */
    draw(
        data:           Graph,
        target:         string | HTMLCanvasElement | null,
        themeName:      string   = 'light',
        infoOnly:       boolean  = false,
        highlightAtoms: number[] = [],
    ): HTMLCanvasElement {
        let canvas = null;

        if (target === null) {
            canvas = document.createElement('canvas');
        }
        else if (target instanceof String) {
            canvas = document.getElementById(target.valueOf());
        }
        else if (typeof target === 'string') {
            canvas = document.getElementById(target);
        }
        else {
            canvas = target;
        }

        if (!(canvas instanceof HTMLCanvasElement)) {
            throw Error('Second argument was not a canvas or the ID of a canvas.');
        }

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        svg.setAttributeNS(null, 'viewBox', '0 0 ' + this.svgDrawer.opts.width + ' ' + this.svgDrawer.opts.height);
        svg.setAttributeNS(null, 'width',  this.svgDrawer.opts.width + '');
        svg.setAttributeNS(null, 'height', this.svgDrawer.opts.height + '');

        this.svgDrawer.draw(data, svg, themeName, null, infoOnly, highlightAtoms);
        this.svgDrawer.svgWrapper.toCanvas(canvas, this.svgDrawer.opts.width, this.svgDrawer.opts.height);
        return canvas;
    }

    /**
     * Returns the total overlap score of the current molecule.
     *
     * @returns The overlap score.
     */
    getTotalOverlapScore(): number {
        return this.svgDrawer.getTotalOverlapScore();
    }

    /**
     * Returns the molecular formula of the loaded molecule as a string.
     *
     * @returns The molecular formula.
     */
    getMolecularFormula(): string {
        return this.svgDrawer.getMolecularFormula();
    }
}
