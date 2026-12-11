import Parser   from './Parser';
import Reaction from './Reaction';

export default class ReactionParser {
    /**
     * Creates a Reaction from a SMILES string.
     *
     * The SMILES string should contain exactly two > symbols, which are used to
     * separate groups of molecules: "REACTANTS>REAGENTS>PRODUCTS".  Within each
     * group, individual molecules are separated with . symbols.  Groups may be
     * empty.
     *
     * Note that SmilesDrawer does not draw reagents when drawing reactions: it
     * only shows their chemical formulas (or possibly common names) on top of
     * the reaction arrow.
     *
     * @param reactionSmiles - A reaction SMILES.
     * @returns A new reaction object.
     */
    static parse(reactionSmiles: string): Reaction {
        let reactants = [];
        let reagents  = [];
        let products  = [];

        const parts = reactionSmiles.split('>');

        if (parts.length !== 3) {
            throw new Error('Invalid reaction SMILES: Expected exactly two ">" symbols.');
        }

        if (parts[0] !== '') {
            const molecules = parts[0].split('.');
            reactants = molecules.map(mol => Parser.parse(mol));
        }

        if (parts[1] !== '') {
            const molecules = parts[1].split('.');
            reagents = molecules.map(mol => Parser.parse(mol));
        }

        if (parts[2] !== '') {
            const molecules = parts[2].split('.');
            products = molecules.map(mol => Parser.parse(mol));
        }

        return new Reaction(reactants, reagents, products);
    }
}
