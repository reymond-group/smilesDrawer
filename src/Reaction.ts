import Graph from './Graph';

/**
 * A class representing a chemical reaction.
 *
 * @property reactants - A list of molecules.
 * @property reagents  - A list of molecules.
 * @property products  - A list of molecules.
 */
export default class Reaction {
    reactants: Graph[];
    reagents:  Graph[];
    products:  Graph[];

    /**
     * The constructor for the Reaction class.
     *
     * @param reactants - A list of molecules.
     * @param reagents  - A list of molecules.
     * @param products  - A list of molecules.
     */
    constructor(reactants: Graph[], reagents: Graph[], products: Graph[]) {
        this.reactants = reactants;
        this.reagents  = reagents;
        this.products  = products;
    }
}
