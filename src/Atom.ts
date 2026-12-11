type Bracket = {
    isotope:   number
    chirality: string
    hcount:    number
    charge:    number
    class:     number
};

type Ringbond = {
    id:   number
    bond: string
};

type PseudoElement = {
    element:         string
    previousElement: string
    count:           number
    hydrogenCount:   number
    charge:          number
};

type PseudoElementMap = {
    [key: string]: PseudoElement
};

/**
 * A class representing an atom.
 *
 * @property idx     - The index of this atom, if it's a heavy atom.
 * @property element - The atomic symbol of this atom. Single-letter symbols are always uppercase. Examples: H, C, F, Br, Si, ...
 *
 * @property isDrawn                - A boolean indicating whether or not this atom is drawn. In contrast to drawExplicit, the bond is drawn neither.
 * @property drawExplicit           - A boolean indicating whether or not this atom is drawn explicitly (for example, a carbon atom). This overrides the default behaviour.
 * @property attachedPseudoElements - A map with containing information for pseudo elements or concatinated elements. The key is comprised of the element symbol and the hydrogen count.
 *
 * @property bracket    - If this atom is defined as a bracket atom in the original SMILES, this object contains all the bracket information. Example: { hcount: {Number}, charge: ['--', '-', '+', '++'], isotope: {Number} }.
 * @property branchBond - The branch bond as defined in the SMILES.
 * @property bondType   - The bond type associated with this array. Examples: -, =, #, ...
 * @property ringbonds  - An array containing the ringbond ids and bond types as specified in the original SMILE.
 *
 * @property rings         - The ids of rings which contain this atom.
 * @property originalRings - Used to back up rings when they are replaced by a bridged ring.
 * @property anchoredRings - The ids of the rings that are anchored to this atom. The centers of anchored rings are translated when this atom is translated.
 * @property bridgedRing   - The id of the bridged ring if the atom is part of a bridged ring.
 * @property isBridge      - A boolean indicating whether or not this atom is part of a bridge in a bridged ring (contained by the largest ring).
 * @property isBridgeNode  - A boolean indicating whether or not this atom is a bridge node (a member of the largest ring in a bridged ring which is connected to a bridge-atom).
 *
 * @property isPartOfAromaticRing - A boolean indicating whether or not this atom is part of an explicitly defined aromatic ring. Example: c1ccccc1.
 * @property bondCount            - The number of bonds in which this atom is participating.
 * @property chirality            - The chirality of this atom if it is a stereocenter (R or S).
 * @property subtreeDepth         - The depth of the subtree coming from a stereocenter.
 */
export default class Atom {
    // Basic Atom Properties
    idx:     number | null;
    element: string;

    // Visualization Properties
    // TODO: Move these to Vertex.
    isDrawn:                boolean;
    drawExplicit:           boolean;
    attachedPseudoElements: PseudoElementMap;

    // SMILES-Specific Properties
    // TODO: Move these to the parser.
    bracket:    Bracket | null;
    branchBond: string  | null;
    bondType:   string;
    ringbonds:  Ringbond[];

    // Ring Maintenance
    rings:         number[];
    originalRings: number[];
    anchoredRings: number[];
    bridgedRing:   number | null;
    isBridge:      boolean;
    isBridgeNode:  boolean;

    // TODO: isBridge is only used once, and isBridgeNode is only used in testing.
    // Mark these as candidates for removal?

    // Molecular Properties
    isPartOfAromaticRing: boolean;
    bondCount:            number;
    chirality:            string;
    isStereoCenter:       boolean;
    subtreeDepth:         number;

    /**
     * The constructor of the Atom class.
     *
     * @param element  - The atomic symbol of the element.
     * @param bondType - The type of the bond associated with this atom.
     */
    constructor(element: string, bondType: string = '-') {
        this.idx     = null;
        // TODO: This logic is SMILES-specific and should move to the parser:
        this.element = element.length === 1 ? element.toUpperCase() : element;

        this.isDrawn                = true;
        this.drawExplicit           = false;
        this.attachedPseudoElements = {};

        this.bracket    = null;
        this.branchBond = null;
        this.bondType   = bondType;
        this.ringbonds  = [];

        this.rings         = [];
        this.originalRings = [];
        this.anchoredRings = [];
        this.bridgedRing   = null;
        this.isBridge      = false;
        this.isBridgeNode  = false;

        this.isPartOfAromaticRing = element !== this.element;
        this.bondCount            = 0;
        this.chirality            = '';
        this.isStereoCenter       = false;
        this.subtreeDepth         = 1;
    }

    get hasAttachedPseudoElements(): boolean {
        return Object.keys(this.attachedPseudoElements).length > 0;
    }

    /**
     * Attaches a pseudo element (e.g. Ac) to the atom.
     * @param element         - The element's atomic symbol (e.g. Br, C, ...).
     * @param previousElement - The element that is part of the main chain (not the terminals that are converted to the pseudo element or concatinated).
     * @param hydrogenCount   - The number of hydrogens attached to the element.
     * @param charge          - The charge of the element.
     */
    attachPseudoElement(element: string, previousElement: string, hydrogenCount: number = 0, charge: number = 0) {
        const key = `${hydrogenCount}${element}${charge}`;

        if (this.attachedPseudoElements[key]) {
            this.attachedPseudoElements[key].count += 1;
        }
        else {
            this.attachedPseudoElements[key] = {
                element:         element,
                count:           1,
                hydrogenCount:   hydrogenCount,
                previousElement: previousElement,
                charge:          charge,
            };
        }
    }

    /**
     * Returns the number of pseudo-elements attached to this atom.
     *
     * @returns The number of attached pseudo elements.
     */
    countAttachedPseudoElements(): number {
        // TODO: This is only used once in a (commented!) function in DrawerBase
        // and twice in a test file. Candidate for removal?
        return Object.keys(this.attachedPseudoElements).length;
    }

    /**
     * Returns the attached pseudo elements sorted by hydrogen count (ascending).
     *
     * @returns The sorted attached pseudo elements.
     */
    getAttachedPseudoElements(): PseudoElementMap {
        const ordered = {};

        Object.keys(this.attachedPseudoElements).sort().forEach((key) => {
            ordered[key] = this.attachedPseudoElements[key];
        });

        return ordered;
    }

    /**
     * Returns whether this atom is a heteroatom (not C and not H).
     *
     * @returns A boolean indicating whether this atom is a heteroatom.
     */
    isHeteroAtom(): boolean {
        // TODO: This is tested but never used. Candidate for removal?
        return this.element !== 'C' && this.element !== 'H';
    }

    /**
     * Defines this atom as the anchor for a ring. When doing repositionings of the vertices and the vertex associated with this atom is moved, the center of this ring is moved as well.
     *
     * @param ringId - A ring id.
     */
    addAnchoredRing(ringId: number): void {
        if (!this.anchoredRings.includes(ringId)) {
            this.anchoredRings.push(ringId);
        }
    }

    /**
     * Backs up the current rings.
     */
    backupRings(): void {
        this.originalRings = Array(this.rings.length);

        for (let i = 0; i < this.rings.length; i++) {
            this.originalRings[i] = this.rings[i];
        }
    }

    /**
     * Restores the most recent backed up rings.
     */
    restoreRings(): void {
        this.rings = Array(this.originalRings.length);

        for (let i = 0; i < this.originalRings.length; i++) {
            this.rings[i] = this.originalRings[i];
        }
    }

    /**
     * Get the atomic number of this atom.
     *
     * @returns The atomic number of this atom.
     */
    getAtomicNumber(): number {
        return Atom.ATOMIC_NUMBERS[this.element];
    }

    /**
     * Counts the implicit hydrogens attached to this atom.
     *
     * This function deals with hydrogens specified in SMILES brackets
     * and inferred based on bond counts and normal valences (see the
     * VALENCES constant below).  It does NOT count any hydrogens that
     * are attached as separate atoms in the SMILES string ([H]Cl).
     *
     * @returns The number of implicit hydrogens attached to this atom.
     */
    countImplicitHydrogens(): number {
        if (this.bracket) {
            if (this.bracket.chirality) {
                // We add hydrogens to chiral atoms explicitly.
                return 0;
            }
            else {
                // But otherwise, the bracket count is accurate.
                return this.bracket.hcount || 0;
            }
        }

        let bonds = this.bondCount;
        if (this.isPartOfAromaticRing) {
            if (this.element !== 'C') {
                // This is a HACK to set heteroatoms to a sensible default.
                // TODO: The correct fix for this is kekulization.
                return 0;
            }

            // This is also definitely a HACK for something...
            // TODO: Figure out what and fix the real issue!
            bonds += 1;
        }

        const valences = Atom.VALENCES[this.element];
        if (valences === undefined) {
            return 0;
        }

        const valence = valences.find(n => (n >= bonds));
        if (valence !== undefined) {
            return valence - bonds;
        }

        return 0;
    }

    // Possible valences according to OpenSMILES
    // http://opensmiles.org/opensmiles.html#orgsbst
    static VALENCES = {
        H:  [1],
        B:  [3],
        C:  [4],
        N:  [3, 5],
        O:  [2],
        F:  [1],
        P:  [3, 5],
        S:  [2, 4, 6],
        Cl: [1],
        Br: [1],
        I:  [1],
    };

    /**
     * A map mapping element symbols to the atomic number.
     */
    static ATOMIC_NUMBERS = {
        H:   1,
        He:  2,
        Li:  3,
        Be:  4,
        B:   5,
        b:   5,
        C:   6,
        c:   6,
        N:   7,
        n:   7,
        O:   8,
        o:   8,
        F:   9,
        Ne:  10,
        Na:  11,
        Mg:  12,
        Al:  13,
        Si:  14,
        P:   15,
        p:   15,
        S:   16,
        s:   16,
        Cl:  17,
        Ar:  18,
        K:   19,
        Ca:  20,
        Sc:  21,
        Ti:  22,
        V:   23,
        Cr:  24,
        Mn:  25,
        Fe:  26,
        Co:  27,
        Ni:  28,
        Cu:  29,
        Zn:  30,
        Ga:  31,
        Ge:  32,
        As:  33,
        Se:  34,
        Br:  35,
        Kr:  36,
        Rb:  37,
        Sr:  38,
        Y:   39,
        Zr:  40,
        Nb:  41,
        Mo:  42,
        Tc:  43,
        Ru:  44,
        Rh:  45,
        Pd:  46,
        Ag:  47,
        Cd:  48,
        In:  49,
        Sn:  50,
        Sb:  51,
        Te:  52,
        I:   53,
        Xe:  54,
        Cs:  55,
        Ba:  56,
        La:  57,
        Ce:  58,
        Pr:  59,
        Nd:  60,
        Pm:  61,
        Sm:  62,
        Eu:  63,
        Gd:  64,
        Tb:  65,
        Dy:  66,
        Ho:  67,
        Er:  68,
        Tm:  69,
        Yb:  70,
        Lu:  71,
        Hf:  72,
        Ta:  73,
        W:   74,
        Re:  75,
        Os:  76,
        Ir:  77,
        Pt:  78,
        Au:  79,
        Hg:  80,
        Tl:  81,
        Pb:  82,
        Bi:  83,
        Po:  84,
        At:  85,
        Rn:  86,
        Fr:  87,
        Ra:  88,
        Ac:  89,
        Th:  90,
        Pa:  91,
        U:   92,
        Np:  93,
        Pu:  94,
        Am:  95,
        Cm:  96,
        Bk:  97,
        Cf:  98,
        Es:  99,
        Fm:  100,
        Md:  101,
        No:  102,
        Lr:  103,
        Rf:  104,
        Db:  105,
        Sg:  106,
        Bh:  107,
        Hs:  108,
        Mt:  109,
        Ds:  110,
        Rg:  111,
        Cn:  112,
        Uut: 113,
        Uuq: 114,
        Uup: 115,
        Uuh: 116,
        Uus: 117,
        Uuo: 118,
    };
}
