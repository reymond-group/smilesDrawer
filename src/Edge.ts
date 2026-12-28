/**
 * A class representing an edge.
 *
 * @property id       - The id of this edge.
 * @property sourceId - The id of the source vertex.
 * @property targetId - The id of the target vertex.
 * @property bondType - The SMILES bond symbol for this edge (single = "-", double = "=", etc).
 * @property weight   - The weight of this edge (single = 1, double = 2, etc).
 * @property center   - Whether or not the bond is centered. For example, this affects straight double bonds.
 * @property wedge    - Wedge direction ("", "up" or "down").
 * @property isPartOfAromaticRing - Whether or not this edge is part of an aromatic ring.
 */
export default class Edge {
    id:       number;
    sourceId: number;
    targetId: number;
    bondType: string;
    weight:   number;
    center:   boolean;
    wedge:    string;

    isPartOfAromaticRing: boolean;
    explicitSingle?:      boolean;

    static WEIGHTS = new Map([
        ['.',  0],
        ['-',  1],
        ['/',  1],
        ['\\', 1],
        ['=',  2],
        ['#',  3],
        ['$',  4],
    ]);

    /**
     * The constructor for the class Edge.
     *
     * @param id       - An id for this edge.
     * @param sourceId - A vertex id.
     * @param targetId - A vertex id.
     * @param bondType - A SMILES bond symbol (default "-").
     */
    constructor(id: number, sourceId: number, targetId: number, bondType: string = '-') {
        this.id       = id;
        this.sourceId = sourceId;
        this.targetId = targetId;
        this.center   = false;
        this.wedge    = '';

        this.isPartOfAromaticRing = false;

        this.setBondType(bondType);
    }

    /**
     * Set the bond type of this edge. This also sets the edge weight.
     *
     * @param bondType - A SMILES bond symbol.
     */
    setBondType(bondType: string) {
        this.bondType = bondType;
        this.weight   = Edge.WEIGHTS.get(bondType);
    }
}
