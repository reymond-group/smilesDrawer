import Atom        from './Atom';
import MathHelper  from './MathHelper';
import Vector2     from './Vector2';

/**
 * A class representing a vertex.
 *
 * @property  id The id of this vertex.
 * @property  value The atom associated with this vertex.
 * @property  position The position of this vertex.
 * @property  previousPosition The position of the previous vertex.
 * @property  edges The ids of edges associated with this vertex.
 * @property  positioned A boolean indicating whether or not this vertex has been positioned.
 * @property  angle The angle of this vertex.
 * @property  neighbours The vertex ids of neighbouring vertices.
 * @property  forcePositioned A boolean indicating whether or not this vertex was positioned using a force-based approach.
 */

export default class Vertex {
    // Basic Properties
    id:         number;
    value:      Atom;
    neighbours: Vertex[];

    // Spanning Tree Properties
    parent:   Vertex | null;
    children: Vertex[];

    // Positioning Properties
    angle:            number  | null;
    positioned:       boolean;
    position:         Vector2 | undefined;
    previousPosition: Vector2 | undefined;
    forcePositioned:  boolean;

    edges: number[]; // TODO?

    /**
     * The constructor for the class Vertex.
     *
     * @param id     - A unique ID for this vertex.
     * @param atom   - The atom associated with this vertex.
     * @param parent - The spanning tree parent of this vertex.
     */
    constructor(id: number, atom: Atom, parent?: Vertex) {
        this.id         = id;
        this.value      = atom;
        this.neighbours = [];

        this.children = [];
        if (parent) {
            this.parent = parent;
            this.neighbours.push(parent);
            parent.neighbours.push(this);
            parent.children.push(this);
        }
        else {
            this.parent = null;
        }

        this.angle            = null;
        this.positioned       = false;
        this.position         = new Vector2(0, 0);
        this.previousPosition = undefined; //new Vector2(0, 0);
        this.forcePositioned  = false;

        this.edges = [];
    }

    get atom(): Atom {
        return this.value;
    }

    /**
     * Add a child vertex id to this vertex as the second child of the neighbours array,
     * except this vertex is the first vertex of the SMILE string, then it is added as the first.
     * This is used to get the correct ordering of neighbours for parity calculations.
     * If a hydrogen is implicitly attached to the chiral center, insert as the third child.
     * @param vertexId      - The vertex to be added as a child of this vertex.
     * @param ringbondIndex - The index of the ringbond.
     */
    addRingbondChild(vertex: Vertex, ringbondIndex: number) {
        // TODO: This is clearly a HACK for something, but is currently
        // required to make R/S stereochemistry work correctly. Figure out
        // what's going on and replace it with something less fragile!
        if (this.value.bracket) {
            let index = 1;

            if (this.id === 0 && this.value.bracket.hcount === 0) {
                index = 0;
            }

            if (this.value.bracket.hcount === 1 && ringbondIndex === 0) {
                index = 2;
            }

            if (this.value.bracket.hcount === 1 && ringbondIndex === 1) {
                if (this.neighbours.length < 3) {
                    index = 2;
                }
                else {
                    index = 3;
                }
            }

            if (this.value.bracket.hcount === null && ringbondIndex === 0) {
                index = 1;
            }

            if (this.value.bracket.hcount === null && ringbondIndex === 1) {
                if (this.neighbours.length < 3) {
                    index = 1;
                }
                else {
                    index = 2;
                }
            }

            this.neighbours.splice(index, 0, vertex);
        }
        else {
            this.neighbours.push(vertex);
        }
    }

    /**
     * Returns true if this vertex is terminal (has no parent or child vertices), otherwise returns false. Always returns true if associated value has property hasAttachedPseudoElements set to true.
     *
     * @returns A boolean indicating whether or not this vertex is terminal.
     */
    isTerminal(): boolean {
        return this.value.hasAttachedPseudoElements || this.neighbours.length < 2;
    }

    /**
     * Returns the angle of this vertexes positional vector. If a reference vector is supplied in relations to this vector, else in relations to the coordinate system.
     *
     * @param {Vector2} [referenceVector=null] - The reference vector.
     * @param {Boolean} [returnAsDegrees=false] - If true, returns angle in degrees, else in radians.
     * @returns {Number} The angle of this vertex.
     */
    getAngle(referenceVector = null, returnAsDegrees = false) {
        let u = null;

        if (referenceVector) {
            u = Vector2.subtract(this.position, referenceVector);
        }
        else if (this.previousPosition) {
            u = Vector2.subtract(this.position, this.previousPosition);
        }
        else {
            u = this.position;
        }

        if (returnAsDegrees) {
            return MathHelper.toDeg(u.angle());
        }

        return u.angle();
    }

    /**
     * Returns the suggested text direction when text is added at the position of this vertex.
     *
     * @param onlyHorizontal - Set this to true to limit the options to left or right.
     * @returns The suggested direction of the text.
     */
    getTextDirection(onlyHorizontal: boolean = false): 'up' | 'down' | 'left' | 'right' {
        const neighbours = this.neighbours.filter(n => n.value.isDrawn);

        // If there is only one vertex in the graph, always draw to the right
        if (neighbours.length === 0) {
            return 'right';
        }

        const angles = neighbours.map(n => this.getAngle(n.position));
        let textAngle = MathHelper.meanAngle(angles);

        if (this.isTerminal() || onlyHorizontal) {
            // Round to 0 or 180 if terminal or only horizontal allowed
            // With only this, text is written to the left if the angle is 90°/1.5708 rad (straight down).
            // So if angle is ~1.5708, force it a bit anti-clock-wise
            if (Math.round(textAngle * 100) / 100 === 1.57) {
                textAngle = textAngle - 0.2;
            }
            textAngle = Math.round(Math.round(textAngle / Math.PI) * Math.PI);
        }
        else {
            // Round to 0, 90, 180 or 270 degree if not terminal
            const halfPi = Math.PI / 2.0;
            textAngle = Math.round(Math.round(textAngle / halfPi) * halfPi);
        }

        if (textAngle === 2) {
            return 'down';
        }
        else if (textAngle === -2) {
            return 'up';
        }
        else if (textAngle === 0) {
            return 'right';
        }
        else if (textAngle === 3 || textAngle === -3) {
            return 'left';
        }
        else {
            return 'down'; // default to down
        }
    }

    /**
     * Returns an array of neighbouring vertices.
     *
     * @param skip - If a value is supplied, the vertex with this id is excluded from the result.
     * @returns An array containing the ids of neighbouring vertices.
     */
    getNeighbours(skip?: Vertex): Vertex[] {
        return this.neighbours.filter(n => n !== skip);
    }

    /**
     * Gets the next vertex in the ring in opposide direction to the supplied vertex id.
     *
     * @param {Vertex[]} vertices The array of vertices for the current molecule.
     * @param {Number} ringId The id of the ring containing this vertex.
     * @param {Number} previousVertexId The id of the previous vertex. The next vertex will be opposite from the vertex with this id as seen from this vertex.
     * @returns {Number} The id of the next vertex in the ring.
     */
    getNextInRing(vertices: Vertex[], ringId: number, previousVertexId: number): number | null {
        for (const neighbour of this.neighbours) {
            if (neighbour.id !== previousVertexId && neighbour.value.rings.includes(ringId)) {
                return neighbour.id;
            }
        }

        return null;
    }
}
