import Options        from './Options';
import Parser         from './Parser';
import ReactionDrawer from './ReactionDrawer';
import ReactionParser from './ReactionParser';
import SvgDrawer      from './SvgDrawer';
import SvgWrapper     from './SvgWrapper';

import {Drawable}        from './Types';
import {MoleculeOptions} from './Types';
import {ReactionOptions} from './Types';
import {ReactionWeights} from './Types';

type SuccessCallback = (x: Drawable) => unknown;
type ErrorCallback   = (x: Error)    => unknown;

type SettingsObject = {
    textAboveArrow?: string
    textBelowArrow?: string
};

export default class SmilesDrawer {
    drawer:         SvgDrawer;
    reactionDrawer: ReactionDrawer;

    constructor(moleculeOptions: MoleculeOptions = {}, reactionOptions: ReactionOptions = {}) {
        this.drawer = new SvgDrawer(moleculeOptions);

        // moleculeOptions gets edited in reactionOptions, so clone
        this.reactionDrawer = new ReactionDrawer(reactionOptions, Options.clone(this.drawer.opts));
    }

    static apply(
        moleculeOptions:  MoleculeOptions = {},
        reactionOptions:  ReactionOptions = {},
        attribute:        string          = 'data-smiles',
        theme:            string          = 'light',
        successCallback?: SuccessCallback,
        errorCallback?:   ErrorCallback,
    ): void {
        const drawer = new SmilesDrawer(moleculeOptions, reactionOptions);
        drawer.apply(attribute, theme, successCallback, errorCallback);
    }

    apply(
        attribute:        string          = 'data-smiles',
        theme:            string          = 'light',
        successCallback?: SuccessCallback,
        errorCallback?:   ErrorCallback,
    ) {
        const elements = document.querySelectorAll(`[${attribute}]`);
        elements.forEach((element) => {
            const smiles = element.getAttribute(attribute);

            if (smiles === null) {
                throw Error('No SMILES provided.');
            }

            let currentTheme = theme;
            let weights = null;

            if (element.hasAttribute('data-smiles-theme')) {
                currentTheme = element.getAttribute('data-smiles-theme');
            }

            if (element.hasAttribute('data-smiles-weights')) {
                weights = element.getAttribute('data-smiles-weights').split(',').map(parseFloat);
            }

            if (element.hasAttribute('data-smiles-reactant-weights')
                || element.hasAttribute('data-smiles-reagent-weights')
                || element.hasAttribute('data-smiles-product-weights')
            ) {
                weights = {reactants: [], reagents: [], products: []};
                if (element.hasAttribute('data-smiles-reactant-weights')) {
                    weights.reactants = element.getAttribute('data-smiles-reactant-weights').split(';').map((v) => {
                        return v.split(',').map(parseFloat);
                    });
                }

                if (element.hasAttribute('data-smiles-reagent-weights')) {
                    weights.reagents = element.getAttribute('data-smiles-reagent-weights').split(';').map((v) => {
                        return v.split(',').map(parseFloat);
                    });
                }

                if (element.hasAttribute('data-smiles-product-weights')) {
                    weights.products = element.getAttribute('data-smiles-product-weights').split(';').map((v) => {
                        return v.split(',').map(parseFloat);
                    });
                }
            }

            if (element.hasAttribute('data-smiles-options') || element.hasAttribute('data-smiles-reaction-options')) {
                let moleculeOptions = {};
                if (element.hasAttribute('data-smiles-options')) {
                    const attr = element.getAttribute('data-smiles-options');
                    try {
                        moleculeOptions = JSON.parse(attr);
                    }
                    catch {
                        moleculeOptions = JSON.parse(attr.replace(/'/g, '"'));
                    }
                }

                let reactionOptions = {};
                if (element.hasAttribute('data-smiles-reaction-options')) {
                    const attr = element.getAttribute('data-smiles-reaction-options');
                    try {
                        reactionOptions = JSON.parse(attr);
                    }
                    catch {
                        reactionOptions = JSON.parse(attr.replace(/'/g, '"'));
                    }
                }

                const smilesDrawer = new SmilesDrawer(moleculeOptions, reactionOptions);
                smilesDrawer.draw(smiles, element, currentTheme, successCallback, errorCallback, weights);
            }
            else {
                this.draw(smiles, element, currentTheme, successCallback, errorCallback, weights);
            }
        });
    }

    /**
     * Draw the smiles to the target.
     *
     * @param smiles          - The SMILES to be depicted.
     * @param target          - The target element.
     * @param theme           - The theme name.
     * @param successCallback - The function called on success.
     * @param errorCallback   - The function called on error.
     * @param weights         - The weights for the gaussians.
     */
    draw(
        smiles:           string,
        target:           unknown,
        theme:            string = 'light',
        successCallback?: SuccessCallback,
        errorCallback?:   ErrorCallback,
        weights?:         ReactionWeights | number[],
    ) {
        let rest = [];
        [smiles, ...rest] = smiles.split(' ');
        const info = rest.join(' ');

        let settings: SettingsObject = {};

        if (info.includes('__')) {
            const settingsString = info.substring(
                info.indexOf('__') + 2,
                info.lastIndexOf('__')
            );

            try {
                settings = JSON.parse(settingsString);
            }
            catch {
                settings = JSON.parse(settingsString.replace(/'/g, '"'));
            }
        }

        const defaultSettings = {
            textAboveArrow: '{reagents}',
            textBelowArrow: '',
        };

        settings = Options.extend(defaultSettings, settings);

        if (smiles.includes('>')) {
            try {
                this.drawReaction(smiles, target, theme, settings, weights as ReactionWeights, successCallback);
            }
            catch (err) {
                if (errorCallback) {
                    errorCallback(err);
                }
                else {
                    console.error(err);
                }
            }
        }
        else {
            try {
                this.drawMolecule(smiles, target, theme, weights as number[], successCallback);
            }
            catch (err) {
                if (errorCallback) {
                    errorCallback(err);
                }
                else {
                    console.error(err);
                }
            }
        }
    }

    drawMolecule(
        smiles:    string,
        target:    unknown,
        theme:     string,
        weights?:  number[],
        callback?: SuccessCallback,
    ): void {
        const parseTree = Parser.parse(smiles);

        if (target === null || target === 'svg') {
            const svg = this.drawer.draw(parseTree, null, theme, weights);
            const dims = this.getDimensions(svg);
            svg.setAttributeNS(null, 'width', '' + dims.w);
            svg.setAttributeNS(null, 'height', '' + dims.h);
            if (callback) {
                callback(svg);
            }
        }
        else if (target === 'canvas') {
            const canvas = this.svgToCanvas(this.drawer.draw(parseTree, null, theme, weights));
            if (callback) {
                callback(canvas);
            }
        }
        else if (target === 'img') {
            const img = this.svgToImg(this.drawer.draw(parseTree, null, theme, weights));
            if (callback) {
                callback(img);
            }
        }
        else if (target instanceof HTMLImageElement) {
            this.svgToImg(this.drawer.draw(parseTree, null, theme, weights), target);
            if (callback) {
                callback(target);
            }
        }
        else if (this.isCanvas(target)) {
            this.svgToCanvas(this.drawer.draw(parseTree, null, theme, weights), target);
            if (callback) {
                callback(target);
            }
        }
        else if (target instanceof SVGSVGElement) {
            this.drawer.draw(parseTree, target, theme, weights);
            if (callback) {
                callback(target);
            }
        }
        else if (typeof target === 'string') {
            const elements = document.querySelectorAll(target);
            elements.forEach((element) => {
                if (element instanceof SVGSVGElement) {
                    this.drawer.draw(parseTree, element, theme, weights);
                    // let dims = this.getDimensions(element);
                    // element.setAttributeNS(null, 'width', '' + dims.w);
                    // element.setAttributeNS(null, 'height', '' + dims.h);
                    if (callback) {
                        callback(element);
                    }
                }
                else if (element instanceof HTMLCanvasElement) {
                    this.svgToCanvas(this.drawer.draw(parseTree, null, theme, weights), element);
                    if (callback) {
                        callback(element);
                    }
                }
                else if (element instanceof HTMLImageElement) {
                    this.svgToImg(this.drawer.draw(parseTree, null, theme, weights), element);
                    if (callback) {
                        callback(element);
                    }
                }
            });
        }
        else {
            throw Error('Second argument was not a drawable element or a CSS selector.');
        }
    }

    drawReaction(
        smiles:    string,
        target:    unknown,
        theme:     string,
        settings:  SettingsObject,
        weights?:  ReactionWeights,
        callback?: SuccessCallback,
    ): void {
        const reaction = ReactionParser.parse(smiles);

        if (target === null || target === 'svg') {
            const svg = this.reactionDrawer.draw(reaction, null, theme, weights, settings.textAboveArrow, settings.textBelowArrow);
            const dims = this.getDimensions(svg);
            svg.setAttributeNS(null, 'width', '' + dims.w);
            svg.setAttributeNS(null, 'height', '' + dims.h);
            if (callback) {
                callback(svg);
            }
        }
        else if (target === 'canvas') {
            const canvas = this.svgToCanvas(this.reactionDrawer.draw(reaction, null, theme, weights, settings.textAboveArrow, settings.textBelowArrow));
            if (callback) {
                callback(canvas);
            }
        }
        else if (target === 'img') {
            const img = this.svgToImg(this.reactionDrawer.draw(reaction, null, theme, weights, settings.textAboveArrow, settings.textBelowArrow));
            if (callback) {
                callback(img);
            }
        }
        else if (target instanceof HTMLImageElement) {
            this.svgToImg(this.reactionDrawer.draw(reaction, null, theme, weights, settings.textAboveArrow, settings.textBelowArrow), target);
            if (callback) {
                callback(target);
            }
        }
        else if (this.isCanvas(target)) {
            this.svgToCanvas(this.reactionDrawer.draw(reaction, null, theme, weights, settings.textAboveArrow, settings.textBelowArrow), target);
            if (callback) {
                callback(target);
            }
        }
        else if (target instanceof SVGSVGElement) {
            this.reactionDrawer.draw(reaction, target, theme, weights, settings.textAboveArrow, settings.textBelowArrow);
            if (callback) {
                callback(target);
            }
        }
        else if (typeof target === 'string') {
            const elements = document.querySelectorAll(target);
            elements.forEach((element) => {
                if (element instanceof SVGSVGElement) {
                    this.reactionDrawer.draw(reaction, element, theme, weights, settings.textAboveArrow, settings.textBelowArrow);
                    // The svg has to have a css width and height set for the other
                    // tags, however, here it would overwrite the chosen width and height
                    if (this.reactionDrawer.opts.scale <= 0) {
                        element.style.width = null;
                        element.style.height = null;
                    }
                    // let dims = this.getDimensions(element);
                    // element.setAttributeNS(null, 'width', '' + dims.w);
                    // element.setAttributeNS(null, 'height', '' + dims.h);
                    if (callback) {
                        callback(element);
                    }
                }
                else if (element instanceof HTMLCanvasElement) {
                    this.svgToCanvas(this.reactionDrawer.draw(reaction, null, theme, weights, settings.textAboveArrow, settings.textBelowArrow), element);
                    if (callback) {
                        callback(element);
                    }
                }
                else if (element instanceof HTMLImageElement) {
                    this.svgToImg(this.reactionDrawer.draw(reaction, null, theme, weights, settings.textAboveArrow, settings.textBelowArrow), element);
                    if (callback) {
                        callback(element);
                    }
                }
            });
        }
        else {
            throw Error('Second argument was not a drawable element or a CSS selector.');
        }
    }

    isCanvas(element: unknown): element is HTMLCanvasElement | OffscreenCanvas {
        return (typeof HTMLCanvasElement !== 'undefined' && element instanceof HTMLCanvasElement)
            || (typeof OffscreenCanvas !== 'undefined' && element instanceof OffscreenCanvas);
    }

    svgToCanvas(svg: SVGSVGElement, canvas?: HTMLCanvasElement | OffscreenCanvas): HTMLCanvasElement | OffscreenCanvas {
        if (!canvas) {
            canvas = document.createElement('canvas');
        }

        const dims = this.getDimensions(canvas, svg);
        SvgWrapper.svgToCanvas(svg, canvas, dims.w, dims.h);
        return canvas;
    }

    svgToImg(svg: SVGSVGElement, img?: HTMLImageElement): HTMLImageElement {
        if (!img) {
            img = document.createElement('img');
        }

        const dims = this.getDimensions(img, svg);
        SvgWrapper.svgToImg(svg, img, dims.w, dims.h);
        return img;
    }

    /**
     *
     * @param element - An element to get dimensions from (?).
     * @param svg     - An optional SVG element (?).
     * @returns The width and height.
     */
    getDimensions(
        element: HTMLImageElement | HTMLCanvasElement | OffscreenCanvas | SVGSVGElement,
        svg?:    SVGSVGElement
    ): {w: number, h: number} {
        // TODO: This function is very confusing!
        // Replace it with something straightforward.
        let w = this.drawer.opts.width;
        let h = this.drawer.opts.height;

        if (this.drawer.opts.scale <= 0) {
            if (!(element instanceof SVGElement)) {
                if (w === null) w = element.width;
                if (h === null) h = element.height;
            }

            if (!(element instanceof OffscreenCanvas)) {
                if (element.style.width !== '') {
                    w = parseInt(element.style.width);
                }

                if (element.style.height !== '') {
                    h = parseInt(element.style.height);
                }
            }
        }
        else if (svg) {
            w = parseFloat(svg.style.width);
            h = parseFloat(svg.style.height);
        }

        return {w: w, h: h};
    }
}
