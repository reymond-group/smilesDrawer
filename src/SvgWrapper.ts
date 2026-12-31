import Line         from './Line';
import MathHelper   from './MathHelper';
import TextHelper   from './TextHelper';
import ThemeManager from './ThemeManager';
import Vector2      from './Vector2';
import Vertex       from './Vertex';

import {AllMoleculeOptions} from './Types';
import {PseudoElementMap}   from './Types';

type WriteTextResult = {
    svg:    SVGSVGElement
    width:  number
    height: number
};

function makeid(length: number): string {
    let   result     = '';
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * characters.length));
    }

    return result;
}

export default class SvgWrapper {
    svg:  SVGSVGElement;
    opts: AllMoleculeOptions;
    uid:  string;

    gradientId:       number;
    defaultGradients: Map<Vertex, string>;
    themeManager:     ThemeManager;

    style:      SVGStyleElement;
    defs:       SVGDefsElement;
    mask:       SVGMaskElement;
    background: SVGGElement;
    highlights: SVGGElement;
    bonds:      SVGGElement;
    atoms:      SVGGElement;

    drawingWidth:  number;
    drawingHeight: number;
    minX:          number;
    maxX:          number;
    minY:          number;
    maxY:          number;

    constructor(
        themeManager: ThemeManager,
        target:       SVGSVGElement | string,
        options:      AllMoleculeOptions,
        clear:        boolean = true,
    ) {
        let svg = null;

        if (target instanceof String) {
            svg = document.getElementById(target.valueOf());
        }
        else if (typeof target === 'string') {
            svg = document.getElementById(target);
        }
        else {
            svg = target;
        }

        if (!(svg instanceof SVGSVGElement)) {
            throw Error('Second argument was not an SVG element or the ID of an SVG element.');
        }

        if (clear) {
            while (svg.firstChild) {
                svg.removeChild(svg.firstChild);
            }
        }

        this.svg  = svg;
        this.opts = options;
        this.uid  = makeid(5);

        this.gradientId       = 0;
        this.defaultGradients = new Map();
        this.themeManager     = themeManager;

        this.style      = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        this.defs       = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        this.mask       = document.createElementNS('http://www.w3.org/2000/svg', 'mask');
        this.background = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.highlights = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.bonds      = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.atoms      = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        // maintain the dimensions
        this.drawingWidth  = 0;
        this.drawingHeight = 0;
        this.maxX          = -Number.MAX_VALUE;
        this.maxY          = -Number.MAX_VALUE;
        this.minX          =  Number.MAX_VALUE;
        this.minY          =  Number.MAX_VALUE;

        // Create styles here as text measurement is done before constructSvg
        this.style.appendChild(document.createTextNode(`
            .element {font: ${this.opts.fontSizeLarge}pt ${this.opts.fontFamily};}
            .sub {font: ${this.opts.fontSizeSmall}pt ${this.opts.fontFamily};}
        `));

        this.svg.appendChild(this.style);
    }

    constructSvg(): SVGSVGElement {
        // make the default masked drawable with a big white rectangle
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttributeNS(null, 'x',      this.minX);
        rect.setAttributeNS(null, 'y',      this.minY);
        rect.setAttributeNS(null, 'width',  this.maxX - this.minX);
        rect.setAttributeNS(null, 'height', this.maxY - this.minY);
        rect.setAttributeNS(null, 'fill',   'white');
        this.mask.prepend(rect);

        // give the mask an id and set bounds explicitly for userSpaceOnUse
        this.mask.setAttributeNS(null, 'id',     this.uid + '-text-mask');
        this.mask.setAttributeNS(null, 'maskUnits', 'userSpaceOnUse');
        this.mask.setAttributeNS(null, 'x',      this.minX);
        this.mask.setAttributeNS(null, 'y',      this.minY);
        this.mask.setAttributeNS(null, 'width',  this.maxX - this.minX);
        this.mask.setAttributeNS(null, 'height', this.maxY - this.minY);

        // use the mask when drawing bonds
        this.bonds.setAttributeNS(null, 'mask', 'url(#' + this.uid + '-text-mask)');

        this.svg.appendChild(this.defs);
        this.svg.appendChild(this.mask);
        this.svg.appendChild(this.background);
        this.svg.appendChild(this.highlights);
        this.svg.appendChild(this.bonds);
        this.svg.appendChild(this.atoms);

        this.updateViewbox(this.opts.scale);
        return this.svg;
    }

    /**
     * Add a background to the svg.
     *
     * @param item - An element to add to the background.
     */
    addBackgroundItem(item: SVGElement): void {
        this.background.appendChild(item);
    }

    /**
     * Get the color or gradient URL for a line.
     *
     * @param vertex1 - The vertex on one end of the bond.
     * @param vertex2 - The vertex on the other end of the bond.
     * @returns A string that can be used as a stroke or fill.
     */
    getBondColor(vertex1: Vertex, vertex2: Vertex): string {
        const c1 = this.themeManager.getColor(vertex1.value.element);
        const c2 = this.themeManager.getColor(vertex2.value.element);

        if (c1 === c2) {
            return c1;
        }

        const cc = this.themeManager.getColor('C');
        const d  = vertex1.position.distance(vertex2.position) / this.opts.bondLength;

        if (d > 0.9 && d < 1.1) {
            // Bonds of a typical length with carbon on one end can share a radial gradient.
            if (c1 === cc) return this.getDefaultGradient(vertex2, c2, cc);
            if (c2 === cc) return this.getDefaultGradient(vertex1, c1, cc);
        }

        return this.createLinearGradient(vertex1.position, vertex2.position, [
            ['20%', c1],
            ['80%', c2],
        ]);
    }

    /**
     * Gets or creates a defaut atom-to-carbon radial gradient around a vertex.
     *
     * @param vertex - The vertex.
     * @param color1 - The color of the vertex (uses the color of the atom by default).
     * @param color2 - The color at the radiuis (uses the color of carbon by default).
     * @returns A "url(#gradient-id)" string that can be used as a stroke or fill.
     */
    getDefaultGradient(vertex: Vertex, color1?: string, color2?: string): string {
        let gradientUrl = this.defaultGradients.get(vertex);
        if (gradientUrl) return gradientUrl;

        gradientUrl = this.createRadialGradient(vertex.position, this.opts.bondLength, [
            ['20%', color1 || this.themeManager.getColor(vertex.value.element)],
            ['80%', color2 || this.themeManager.getColor('C')],
        ]);

        this.defaultGradients.set(vertex, gradientUrl);
        return gradientUrl;
    }

    /**
     * Create a radial gradient around a point.
     *
     * @param point  - The central point.
     * @param radius - A radius around that point.
     * @param stops  - An array of (offset, color) pairs.
     * @returns A "url(#gradient-id)" string that can be used as a stroke or fill.
     */
    createRadialGradient(point: Vector2, radius: number, stops: [string, string][]): string {
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'radialGradient');
        const gradientId = this.uid + `-atom-${this.gradientId++}`;

        gradient.setAttributeNS(null, 'id', gradientId);
        gradient.setAttributeNS(null, 'gradientUnits', 'userSpaceOnUse');
        gradient.setAttributeNS(null, 'cx', point.x);
        gradient.setAttributeNS(null, 'cy', point.y);
        gradient.setAttributeNS(null, 'r',  radius);

        for (const [offset, color] of stops) {
            const stop = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
            stop.setAttributeNS(null, 'offset',     offset);
            stop.setAttributeNS(null, 'stop-color', color);
            gradient.appendChild(stop);
        }

        this.defs.appendChild(gradient);
        return `url(#${gradientId})`;
    }

    /**
     * Create a linear gradient between two points.
     *
     * @param point1 - The first point.
     * @param point2 - The second point.
     * @param stops  - An array of (offset, color) pairs.
     * @returns A "url(#gradient-id)" string that can be used as a stroke or fill.
     */
    createLinearGradient(point1: Vector2, point2: Vector2, stops: [string, string][]): string {
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        const gradientId = this.uid + `-bond-${this.gradientId++}`;

        gradient.setAttributeNS(null, 'id', gradientId);
        gradient.setAttributeNS(null, 'gradientUnits', 'userSpaceOnUse');
        gradient.setAttributeNS(null, 'x1', point1.x);
        gradient.setAttributeNS(null, 'y1', point1.y);
        gradient.setAttributeNS(null, 'x2', point2.x);
        gradient.setAttributeNS(null, 'y2', point2.y);

        for (const [offset, color] of stops) {
            const stop = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
            stop.setAttributeNS(null, 'offset',     offset);
            stop.setAttributeNS(null, 'stop-color', color);
            gradient.appendChild(stop);
        }

        this.defs.appendChild(gradient);
        return `url(#${gradientId})`;
    }

    /**
     * Determine drawing dimensiosn based on vertex positions.
     *
     * @param vertices- An array of vertices containing the vertices associated with the current molecule.
     */
    determineDimensions(vertices: Vertex[]): void {
        for (let i = 0; i < vertices.length; i++) {
            if (!vertices[i].value.isDrawn) {
                continue;
            }

            const p = vertices[i].position;
            if (this.maxX < p.x) this.maxX = p.x;
            if (this.maxY < p.y) this.maxY = p.y;
            if (this.minX > p.x) this.minX = p.x;
            if (this.minY > p.y) this.minY = p.y;
        }

        // Add padding
        const padding = this.opts.padding;
        this.maxX += padding;
        this.maxY += padding;
        this.minX -= padding;
        this.minY -= padding;

        this.drawingWidth = this.maxX - this.minX;
        this.drawingHeight = this.maxY - this.minY;
    }

    updateViewbox(scale: number): void {
        let x      = this.minX;
        let y      = this.minY;
        let width  = this.maxX - this.minX;
        let height = this.maxY - this.minY;

        if (scale <= 0.0) {
            if (width > height) {
                const diff = width - height;
                height = width;
                y -= diff / 2.0;
            }
            else {
                const diff = height - width;
                width = height;
                x -= diff / 2.0;
            }
        }
        else {
            this.svg.style.width  = scale * width + 'px';
            this.svg.style.height = scale * height + 'px';
        }

        this.svg.setAttributeNS(null, 'viewBox', `${x} ${y} ${width} ${height}`);
    }

    /**
     * Draw an svg ellipse as a ball.
     *
     * @param x           - The x position of the text.
     * @param y           - The y position of the text.
     * @param elementName - The atomic symbol of the element.
     */
    drawBall(x: number, y: number, elementName: string): void {
        const r = this.opts.bondLength / 4.5;

        if (x - r < this.minX) {
            this.minX = x - r;
        }

        if (x + r > this.maxX) {
            this.maxX = x + r;
        }

        if (y - r < this.minY) {
            this.minY = y - r;
        }

        if (y + r > this.maxY) {
            this.maxY = y + r;
        }

        const ball = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        ball.setAttributeNS(null, 'cx', x);
        ball.setAttributeNS(null, 'cy', y);
        ball.setAttributeNS(null, 'r',  r);
        ball.setAttributeNS(null, 'fill', this.themeManager.getColor(elementName));
        this.atoms.appendChild(ball);
    }

    /**
     * Draw a solid wedge.
     *
     * The chiral center should be the "from" point of the line.
     *
     * @param line  - The line object to create the wedge from.
     * @param color - A CSS color or url(#gradient-id) (defaults to black).
     */
    drawWedge(line: Line, color: string = '#000'): void {
        const normals = Vector2.units(line.from, line.to);

        const t = Vector2.add(line.from, Vector2.multiply(normals[0], this.opts.bondThickness / 2.0));
        const u = Vector2.add(line.to,   Vector2.multiply(normals[0], 3.0 + this.opts.fontSizeLarge / 4.0));
        const v = Vector2.add(line.to,   Vector2.multiply(normals[1], 3.0 + this.opts.fontSizeLarge / 4.0));
        const w = Vector2.add(line.from, Vector2.multiply(normals[1], this.opts.bondThickness / 2.0));

        const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        polygon.setAttributeNS(null, 'points', `${t.x},${t.y} ${u.x},${u.y} ${v.x},${v.y} ${w.x},${w.y}`);
        polygon.setAttributeNS(null, 'fill',   color);
        this.bonds.appendChild(polygon);
    }

    /**
     * Draw a highlight for an atom
     *
     * @param x     - The x position of the highlight
     * @param y     - The y position of the highlight
     * @param color - The color of the highlight, default #03fc9d
     */
    drawAtomHighlight(x: number, y: number, color: string = '#03fc9d'): void {
        const ball = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        ball.setAttributeNS(null, 'cx', x);
        ball.setAttributeNS(null, 'cy', y);
        ball.setAttributeNS(null, 'r', this.opts.bondLength / 3);
        ball.setAttributeNS(null, 'fill', color);

        this.highlights.appendChild(ball);
    }

    /**
     * Draw a dashed wedge.
     *
     * The chiral center should be the "from" point of the line.
     *
     * @param line  - A line.
     * @param color - A CSS color or url(#gradient-id) (defaults to black).
     */
    drawDashedWedge(line: Line, color: string = '#000'): void {
        const length  = line.getLength();
        const normals = Vector2.units(line.from, line.to);
        const dir     = Vector2.subtract(line.to, line.from).normalize();
        const step    = 1.25 / (length / (this.opts.bondLength / 10.0));

        for (let t = 0.0; t < 1.0; t += step) {
            const to         = Vector2.multiply(dir, t * length);
            const startDash  = Vector2.add(line.from, to);
            const width      = this.opts.fontSizeLarge / 2.0 * t;
            const dashOffset = Vector2.multiply(normals[0], width);

            startDash.subtract(dashOffset);
            const endDash = startDash.clone();
            endDash.add(Vector2.multiply(dashOffset, 2.0));

            this.drawLine(new Line(startDash, endDash), false, color);
        }
    }

    /**
     * Draws a debug dot at a given coordinate and adds text.
     *
     * @param x     - The x coordinate.
     * @param y     - The y coordindate.
     * @param text  - A text string.
     * @param color - A color in hex form.
     */
    drawDebugPoint(x: number, y: number, text: string = '', color: string = '#f00'): void {
        const point = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        point.setAttributeNS(null, 'cx', x);
        point.setAttributeNS(null, 'cy', y);
        point.setAttributeNS(null, 'r', '2');
        point.setAttributeNS(null, 'fill', color);
        this.atoms.appendChild(point);

        this.drawDebugText(x + 2, y - 2, text, color);
    }

    /**
     * Draws a debug text message at a given position
     *
     * @param x     - The x coordinate.
     * @param y     - The y coordindate.
     * @param text  - A text string.
     * @param color - A color in hex form.
     */
    drawDebugText(x: number, y: number, text: string, color = '#f00'): void {
        const textElem = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        textElem.setAttributeNS(null, 'x', x);
        textElem.setAttributeNS(null, 'y', y);
        textElem.setAttributeNS(null, 'class', 'debug');
        textElem.setAttributeNS(null, 'fill', color);
        textElem.setAttributeNS(null, 'style', 'font: 5px sans-serif');
        textElem.appendChild(document.createTextNode(text));
        this.atoms.appendChild(textElem);
    }

    /**
     * Draws a ring.
     *
     * @param x - The x coordinate of the ring.
     * @param y - The y coordinate of the ring.
     * @param s - The side length of the ring.
     */
    drawRing(x: number, y: number, s: number): void {
        const circleElem = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        const radius = MathHelper.apothemFromSideLength(this.opts.bondLength, s);
        circleElem.setAttributeNS(null, 'cx', x);
        circleElem.setAttributeNS(null, 'cy', y);
        circleElem.setAttributeNS(null, 'r', radius - this.opts.bondSpacing);
        circleElem.setAttributeNS(null, 'stroke', this.themeManager.getColor('C'));
        circleElem.setAttributeNS(null, 'stroke-width', this.opts.bondThickness);
        circleElem.setAttributeNS(null, 'fill', 'none');
        this.bonds.appendChild(circleElem);
    }

    /**
     * Draws a line.
     *
     * @param line    - A line.
     * @param dashed  - Defaults to false.
     * @param color   - A CSS color or url(#gradient-id).
     * @param linecap - Defaults to round.
     *
     * TODO: Promote `color` to be the second argument, and maybe make it required.
     * If we make it required, we should do that for other drawing functions as well.
     * This is API-changing, so save it for v3.0...
     */
    drawLine(line: Line, dashed: boolean = false, color: string = '#000', linecap: string = 'round') {
        const lineElem = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        lineElem.setAttributeNS(null, 'x1', line.from.x);
        lineElem.setAttributeNS(null, 'y1', line.from.y);
        lineElem.setAttributeNS(null, 'x2', line.to.x);
        lineElem.setAttributeNS(null, 'y2', line.to.y);

        lineElem.setAttributeNS(null, 'stroke',         color);
        lineElem.setAttributeNS(null, 'stroke-width',   this.opts.bondThickness);
        lineElem.setAttributeNS(null, 'stroke-linecap', linecap);
        if (dashed) {
            lineElem.setAttributeNS(null, 'stroke-dasharray', '5,5');
        }

        this.bonds.appendChild(lineElem);
    }

    /**
     * Draw a point.
     *
     * @param x           - The x position of the point.
     * @param y           - The y position of the point.
     * @param elementName - The atomic symbol of the element.
     */
    drawPoint(x: number, y: number, elementName: string) {
        const r = 0.75;

        if (x - r < this.minX) {
            this.minX = x - r;
        }

        if (x + r > this.maxX) {
            this.maxX = x + r;
        }

        if (y - r < this.minY) {
            this.minY = y - r;
        }

        if (y + r > this.maxY) {
            this.maxY = y + r;
        }

        // first create a mask
        const mask = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        mask.setAttributeNS(null, 'cx', x);
        mask.setAttributeNS(null, 'cy', y);
        mask.setAttributeNS(null, 'r', '1.5');
        mask.setAttributeNS(null, 'fill', 'black');
        this.mask.appendChild(mask);

        // now create the point
        const point = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        point.setAttributeNS(null, 'cx', x);
        point.setAttributeNS(null, 'cy', y);
        point.setAttributeNS(null, 'r', r);
        point.setAttributeNS(null, 'fill', this.themeManager.getColor(elementName));
        this.atoms.appendChild(point);
    }

    /**
     * Draw a text to the canvas.
     *
     * @param x                     - The x position of the text.
     * @param y                     - The y position of the text.
     * @param elementName           - The name of the element (single-letter).
     * @param hydrogens             - The number of hydrogen atoms.
     * @param direction             - The direction of the text in relation to the associated vertex.
     * @param isTerminal            - A boolean indicating whether or not the vertex is terminal.
     * @param charge                - The charge of the atom.
     * @param isotope               - The isotope number.
     * @param totalVertices         - The total number of vertices in the graph.
     * @param attachedPseudoElement - A map with containing information for pseudo elements or concatinated elements. The key is comprised of the element symbol and the hydrogen count.
     */
    drawText(
        x:                     number,
        y:                     number,
        elementName:           string,
        hydrogens:             number,
        direction:             string,
        isTerminal:            boolean,
        charge:                number,
        isotope:               number,
        totalVertices:         number,
        attachedPseudoElement: PseudoElementMap = {}
    ): void {
        const text    = [];
        let   display = elementName;

        // Suppress the charge only when the entire group is abbreviated as NO₂.
        if (charge === 1 && elementName === 'N' && '0O' in attachedPseudoElement && '0O-1' in attachedPseudoElement) {
            if (Object.keys(attachedPseudoElement).length === 2
                && attachedPseudoElement['0O'].count === 1 && attachedPseudoElement['0O-1'].count === 1
            ) {
                charge = 0;
            }
            attachedPseudoElement = {'0O': {element: 'O', count: 2, hydrogenCount: 0, previousElement: 'C', charge: 0}};
        }

        if (charge !== 0 && charge !== null) {
            display += TextHelper.createUnicodeCharge(charge);
        }

        if (isotope !== 0 && isotope !== null) {
            display = TextHelper.createUnicodeSuperscript(isotope) + display;
        }

        text.push([display, elementName]);

        if (hydrogens > 0) {
            text.push(['H' + TextHelper.createUnicodeCount(hydrogens), 'H']);
        }

        for (const pe of Object.values(attachedPseudoElement)) {
            let pe_display = pe.element;

            if (pe.count > 1) {
                pe_display += TextHelper.createUnicodeSubscript(pe.count);
            }

            if (pe.charge) {
                pe_display += TextHelper.createUnicodeCharge(pe.charge);
            }

            text.push([pe_display, pe.element]);

            const hcount = pe.hydrogenCount * pe.count;
            if (hcount > 0) {
                text.push(['H' + TextHelper.createUnicodeCount(hcount), 'H']);
            }
        }

        this.write(text, direction, x, y, totalVertices === 1);
    }

    /**
     * Draw highlights under the heavy atoms (blurred using a CSS filter).
     *
     * @param weights - An array of weights, one for each heavy atom.
     * @param points  - An array of points, one for each heavy atom.
     * @param scale   - A multiplier used to normalize the weights (typically 1/max(abs(weights))).
     */
    drawWeights(weights: number[], points: Vector2[], scale: number): void {
        // NOTE: This calculates the highlight circle radius and the blur radius
        // based on opts.weights.sigma and tries to mimic the existing (GaussDrawer)
        // output.  We'll eventually want dedicated options for those instead.
        const sigma = this.opts.weights.sigma;

        // Use the first and last colors in the color map, if given.
        // Default to the same values as GaussDrawer (https://loading.io/color/feature/PiYG-11/).
        // TODO: Suport a full color map and the option to disable opacity scaling.
        const cmap = this.opts.weights.colormap;
        const pos  = (cmap == null) ? '#4d9221' : cmap[cmap.length - 1];
        const neg  = (cmap == null) ? '#c51b7d' : cmap[0];

        // This uses a CSS blur because it's simple and because different browsers
        // interpret feGaussianBlur's stdDeviation attribute differently (σ vs 2σ).
        // TODO: Test this in other rendering engines, and if they can't handle it,
        // add feGaussianBlur back as a fallback / configuration option.
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttributeNS(null, 'style', `filter:blur(${sigma / 2}px)`);
        this.background.appendChild(g);

        for (let i = 0; i < weights.length; ++i) {
            const weight = weights[i];
            const point  = points[i];
            if (!weight) continue;

            let color = (weight > 0) ? pos : neg;
            color = `rgb(from ${color} r g b / ${Math.abs(weight) * scale})`;

            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttributeNS(null, 'cx',   point.x);
            circle.setAttributeNS(null, 'cy',   point.y);
            circle.setAttributeNS(null, 'r',    sigma);
            circle.setAttributeNS(null, 'fill', color);
            g.appendChild(circle);
        }
    }

    write(text: [string, string][], direction: string, x: number, y: number, singleVertex: boolean): void {
        const partWidths = text.map(part =>
            TextHelper.measure(part[0], this.opts.fontSizeLarge, this.opts.fontFamily).width);

        // Measure element name only, without charge or isotope ...
        const bbox = TextHelper.measure(text[0][1], this.opts.fontSizeLarge, this.opts.fontFamily);

        // For left-direction text with charges/isotopes, account for
        // the extra width from decorations without inflating the bbox
        if (direction === 'left' && text[0][0] !== text[0][1]) {
            bbox.width = partWidths[0];
        }

        const textWidth = partWidths.reduce((sum, width) => sum + width, 0);
        const maxPartWidth = partWidths.reduce((max, width) => Math.max(max, width), 0);
        const extentWidth = (direction === 'left' || direction === 'right')
            ? textWidth
            : maxPartWidth;
        const textStart = direction === 'left'
            ? x + bbox.width / 2.0 - extentWidth
            : x - bbox.width / 2.0;
        const textEnd = direction === 'left'
            ? x + bbox.width / 2.0
            : textStart + extentWidth;

        // Get the approximate width and height of text and add update max/min
        // to allow for narrower paddings
        if (singleVertex) {
            if (x + bbox.width * text.length > this.maxX) {
                this.maxX = x + bbox.width * text.length;
            }
            if (x - bbox.width / 2.0 < this.minX) {
                this.minX = x - bbox.width / 2.0;
            }
            if (y - bbox.height < this.minY) {
                this.minY = y - bbox.height;
            }
            if (y + bbox.height > this.maxY) {
                this.maxY = y + bbox.height;
            }
        }
        else {
            if (direction !== 'right') {
                if (x + bbox.width * text.length > this.maxX) {
                    this.maxX = x + bbox.width * text.length;
                }
                if (x - bbox.width * text.length < this.minX) {
                    this.minX = x - bbox.width * text.length;
                }
            }
            else {
                if (x + bbox.width * text.length > this.maxX) {
                    this.maxX = x + bbox.width * text.length;
                }
                if (x - bbox.width / 2.0 < this.minX) {
                    this.minX = x - bbox.width / 2.0;
                }
            }

            if (y - bbox.height < this.minY) {
                this.minY = y - bbox.height;
            }

            if (y + bbox.height > this.maxY) {
                this.maxY = y + bbox.height;
            }

            if (direction === 'down') {
                if (y + 0.8 * bbox.height * text.length > this.maxY) {
                    this.maxY = y + 0.8 * bbox.height * text.length;
                }
            }

            if (direction === 'up') {
                if (y - 0.8 * bbox.height * text.length < this.minY) {
                    this.minY = y - 0.8 * bbox.height * text.length;
                }
            }
        }

        if (textStart < this.minX) {
            this.minX = textStart;
        }
        if (textEnd > this.maxX) {
            this.maxX = textEnd;
        }

        const cx = x;
        const cy = y;

        // Draw the text
        const textElem = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        textElem.setAttributeNS(null, 'class', 'element');
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        textElem.setAttributeNS(null, 'fill', '#ffffff');

        if (direction === 'left') {
            text = text.reverse();
        }

        if (direction === 'right' || direction === 'down' || direction === 'up') {
            x -= bbox.width / 2.0;
        }

        if (direction === 'left') {
            x += bbox.width / 2.0;
        }

        text.forEach((part, i) => {
            const display = part[0];
            const elementName = part[1];
            const tspanElem = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
            tspanElem.setAttributeNS(null, 'fill', this.themeManager.getColor(elementName));
            tspanElem.textContent = display;

            if (direction === 'up' || direction === 'down') {
                tspanElem.setAttributeNS(null, 'x', '0px');
                if (direction === 'up') {
                    tspanElem.setAttributeNS(null, 'y', `-${0.9 * i}em`);
                }
                else {
                    tspanElem.setAttributeNS(null, 'y', `${0.9 * i}em`);
                }
            }

            textElem.appendChild(tspanElem);
        });

        textElem.setAttributeNS(null, 'data-direction', direction);

        if (direction === 'left' || direction === 'right') {
            textElem.setAttributeNS(null, 'dominant-baseline', 'alphabetic');
            textElem.setAttributeNS(null, 'y', '0.36em');
        }
        else {
            textElem.setAttributeNS(null, 'dominant-baseline', 'central');
        }

        if (direction === 'left') {
            textElem.setAttributeNS(null, 'text-anchor', 'end');
        }

        g.appendChild(textElem);

        g.setAttributeNS(null, 'style', `transform: translateX(${x}px) translateY(${y}px)`);

        let maskRadius = this.opts.fontSizeLarge * 0.75;
        if (text[0][1].length > 1) {
            maskRadius = this.opts.fontSizeLarge * 1.1;
        }

        const mask = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        mask.setAttributeNS(null, 'cx', cx);
        mask.setAttributeNS(null, 'cy', cy);
        mask.setAttributeNS(null, 'r', maskRadius);
        mask.setAttributeNS(null, 'fill', 'black');

        this.mask.appendChild(mask);

        this.atoms.appendChild(g);
    }

    /**
     * Draw the wrapped SVG to a canvas.
     *
     * @param canvas - The canvas element to draw the svg to.
     */
    toCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
        const image = new Image();

        image.onload = function() {
            canvas.width = width;
            canvas.height = height;
            canvas.getContext('2d').drawImage(image, 0, 0, width, height);
        };

        image.src = 'data:image/svg+xml;charset-utf-8,' + encodeURIComponent(this.svg.outerHTML);
    }

    /**
     * Convert an SVG to a canvas. Warning: This happens async!
     *
     * @param svg      - The original SVG.
     * @param canvas   - The canvas to draw to.
     * @param width    - The target width of the canvas.
     * @param height   - The target height of the canvas.
     * @param callback - An optional callback to run when drawing has finished.
     *
     * @returns The input html canvas element after drawing to.
     */
    static svgToCanvas(
        svg:       SVGSVGElement,
        canvas:    HTMLCanvasElement | OffscreenCanvas,
        width:     number,
        height:    number,
        callback?: (HTMLCanvasElement) => void,
    ): HTMLCanvasElement | OffscreenCanvas {
        svg.setAttributeNS(null, 'width',  width);
        svg.setAttributeNS(null, 'height', height);

        const image = document.createElement('img');
        image.onload = function() {
            canvas.width  = width;
            canvas.height = height;

            const context = canvas.getContext('2d');
            context.imageSmoothingEnabled = false;
            context.drawImage(image, 0, 0, width, height);

            if (callback) {
                callback(canvas);
            }
        };

        image.onerror = function(err) {
            console.log(err);
        };

        image.src = 'data:image/svg+xml;charset-utf-8,' + encodeURIComponent(svg.outerHTML);
        return canvas;
    }

    /**
     * Convert an SVG to a image. Warning: This happens async!
     *
     * @param svg    - The original SVG.
     * @param img    - The HTML image to draw to.
     * @param width  - The target width of the image.
     * @param height - The target height of the image.
     */
    static svgToImg(
        svg:    SVGSVGElement,
        img:    HTMLImageElement,
        width:  number,
        height: number,
    ): void {
        const canvas = document.createElement('canvas');
        this.svgToCanvas(svg, canvas, width, height, () => {
            img.src = canvas.toDataURL('image/png');
        });
    }

    /**
     * Create an SVG element containing text.
     *
     * @param text         - The text to write.
     * @param themeManager - A ThemeManager to get colors from.
     * @param fontSize     - The font size.
     * @param fontFamily   - The font family.
     *
     * @returns An object containing the new SVG and its dimensions.
     */
    static writeText(
        text:         string,
        themeManager: ThemeManager,
        fontSize:     number,
        fontFamily:   string,
        maxWidth:     number = Number.MAX_SAFE_INTEGER,
    ): WriteTextResult {
        const svg   = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        style.appendChild(document.createTextNode(`
            .text {
                font: ${fontSize}pt ${fontFamily};
                dominant-baseline: alphabetic;
            }
        `));
        svg.appendChild(style);

        const textElem = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        textElem.setAttributeNS(null, 'class', 'text');

        const lines = [];
        text.split('\n').forEach((line) => {
            const dims = TextHelper.measure(line, fontSize, fontFamily);
            if (dims.width >= maxWidth) {
                const words  = line.split(' ');
                let   offset = 0;

                for (let i = 0; i < words.length; i++) {
                    const part     = words.slice(offset, i + 1).join(' ');
                    const partDims = TextHelper.measure(part, fontSize, fontFamily);

                    if (partDims.width > maxWidth && i > offset) {
                        lines.push(words.slice(offset, i).join(' '));
                        offset = i;
                    }
                }

                if (offset < words.length) {
                    lines.push(words.slice(offset, words.length).join(' '));
                }
            }
            else {
                lines.push(line);
            }
        });

        let maxLineWidth = 0.0;
        lines.forEach((line, i) => {
            const tspanElem = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
            tspanElem.setAttributeNS(null, 'fill', themeManager.getColor('C'));
            tspanElem.textContent = line;
            tspanElem.setAttributeNS(null, 'x', '0px');
            tspanElem.setAttributeNS(null, 'y', `${i + 1}em`);
            textElem.appendChild(tspanElem);

            const dims = TextHelper.measure(line, fontSize, fontFamily);
            maxLineWidth = Math.max(maxLineWidth, dims.width);
        });

        textElem.setAttributeNS(null, 'transform',   `translate(${maxLineWidth / 2}, 0)`);
        textElem.setAttributeNS(null, 'text-anchor', 'middle');

        svg.appendChild(textElem);

        // The extra 0.4 here is to account for any subscripts on the bottom line.
        return {svg: svg, width: maxLineWidth, height: (lines.length + 0.4) * TextHelper.pt2px(fontSize)};
    }
}
