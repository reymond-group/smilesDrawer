import Vector2 from './Vector2';

/**
 * A class representing a line.
 *
 * @property from - The Vector2 defining the start of the line.
 * @property to   - The Vector2 defining the end of the line.
 */
export default class Line {
    from: Vector2;
    to:   Vector2;

    /**
     * The constructor for the class Line.
     *
     * @param from - A vector marking the beginning of the line.
     * @param to   - A vector marking the end of the line.
     */
    constructor(from: Vector2, to: Vector2) {
        this.from = from;
        this.to   = to;
    }

    /**
     * Clones this line and returns the clone.
     *
     * @returns A clone of this line.
     */
    clone(): Line {
        return new Line(this.from.clone(), this.to.clone());
    }

    /**
     * Returns the length of this line.
     *
     * @returns The length of this line.
     */
    getLength(): number {
        const dx = this.to.x - this.from.x;
        const dy = this.to.y - this.from.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Shortens this line from the "from" direction by a given value (in pixels).
     *
     * @param by - The length in pixels to shorten the vector by.
     *
     * @returns This line.
     */
    shortenFrom(by: number): this {
        const f = Vector2.subtract(this.to, this.from);
        f.normalize().multiply(by);

        this.from.add(f);
        return this;
    }

    /**
     * Shortens this line from the "to" direction by a given value (in pixels).
     *
     * @param by - The length in pixels to shorten the vector by.
     *
     * @returns This line.
     */
    shortenTo(by: number): this {
        const f = Vector2.subtract(this.from, this.to);
        f.normalize().multiply(by);

        this.to.add(f);
        return this;
    }

    /**
     * Shortens this line from both directions by a given value (in pixels).
     *
     * @param by - The length in pixels to shorten the vector by.
     *
     * @returns This line.
     */
    shorten(by: number): this {
        const f = Vector2.subtract(this.from, this.to);
        f.normalize().multiply(by / 2.0);

        this.to.add(f);
        this.from.subtract(f);
        return this;
    }

    /**
     * Translates (slides) the line around the plane.
     *
     * @param dx - A number to be added to the X coordinates.
     * @param dy - A number to be added to the Y coordinates.
     *
     * @returns This line.
     */
    translate(dx: number, dy: number): this {
        this.from.x += dx;
        this.from.y += dy;
        this.to.x   += dx;
        this.to.y   += dy;
        return this;
    }
}
