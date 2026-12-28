export type Drawable = HTMLCanvasElement | HTMLImageElement | OffscreenCanvas | SVGSVGElement;

export type PseudoElement = {
    element:         string
    previousElement: string
    count:           number
    hydrogenCount:   number
    charge:          number
};

export type PseudoElementMap = {
    [key: string]: PseudoElement
};

export type ReactionWeights = {
    reactants?: number[][]
    reagents?:  number[][]
    products?:  number[][]
};

export type Theme = {
    FOREGROUND:    string // Optional in v2-
    BACKGROUND:    string // Optional in v2-
    C:             string // Optional in v3+
    [key: string]: string
};

export type ThemeMap = {
    [key: string]: Theme
};

export type AllMoleculeOptions = {
    // Image Size Control
    width:   number
    height:  number
    padding: number
    scale:   number

    // Atom Visualization
    atomVisualization: 'default' | 'balls' | 'allballs' | 'none'
    showCarbons:       'default' | 'terminal' | 'acyclic' | 'all' | 'none'
    terminalCarbons:   boolean // Deprecated!
    explicitHydrogens: boolean
    compactDrawing:    boolean

    fontFamily:    string
    fontSizeLarge: number
    fontSizeSmall: number

    // Bond Visualization
    bondLength:      number
    shortBondLength: number
    bondThickness:   number
    bondSpacing:     number
    isomeric:        boolean
    kekulize:        boolean

    // Overlap Resolution
    overlapSensitivity:          number
    overlapResolutionIterations: number

    // Advanced Options
    experimentalSSSR:    false
    experimentalWeights: false
    debug:               boolean

    // Kamada-Kawai Parameters
    kkThreshold:         number
    kkInnerThreshold:    number
    kkMaxIteration:      number
    kkMaxInnerIteration: number
    kkMaxEnergy:         number

    // Gaussian Atom Highlighting
    weights: {
        colormap?:         string[]
        additionalPadding: number
        sigma:             number
        interval:          number
        opacity:           number
    }

    // Color Scheme Control
    themes: ThemeMap
};

export type AllReactionOptions = {
    scale:      number
    fontSize:   number
    fontFamily: string
    spacing:    number

    plus: {
        size:      number
        thickness: number
    }

    arrow: {
        length:    number
        headSize:  number
        thickness: number
        margin:    number
    }

    weights: {
        normalize: boolean
    }
};

// TypeScript magic from Stack Overflow:
// https://stackoverflow.com/a/40076355
export type DeepPartial<T> = {
    [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type MoleculeOptions = DeepPartial<AllMoleculeOptions>;
export type ReactionOptions = DeepPartial<AllReactionOptions>;
