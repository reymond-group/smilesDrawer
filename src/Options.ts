import {DeepPartial} from './Types';

function isObject(value: unknown): value is object {
    return Object.prototype.toString.call(value) === '[object Object]';
}

export default class Options {
    /**
     * Performs a deep copy of an object and all nested objects.
     *
     * This function only performs a deep copy on Object types.
     * Arrays and other types get shallow copies. There is also
     * no logic to prevent infinite loops in the case that the
     * object tree contains a loop.
     *
     * @param original - An object to clone.
     *
     * @eturns A deep copy of the original object.
     */
    static clone<T extends object>(original: T): T {
        const copy = Object.assign({}, original);

        for (const [key, value] of Object.entries(copy)) {
            if (isObject(value)) {
                copy[key] = this.clone(value);
            }
        }

        return copy;
    }

    /**
     * A helper method to extend default options with user-supplied ones.
     *
     * This function makes a deep copy of the default options and returns
     * the copy, so it's safe to pass a shared default configuration into
     * this function repeatedly.
     *
     * @param defaults - A full set of default configurations.
     * @param partials - Any number of partial configurations to be merged.
     *
     * @returns The new merged options, with all values set.
     */
    static extend<T extends object>(defaults: T, ...partials: DeepPartial<T>[]): T {
        const extended = this.clone(defaults);

        for (const partial of partials) {
            // It used to be safe to pass undefined to this function,
            // so let's keep it that way to avoid user-side crashes.
            if (partial != undefined) {
                this.merge(extended, partial);
            }
        }

        return extended;
    }

    /**
     * Merges values from a partial object into a full one.
     *
     * This function modifies the full object but does not modify the
     * partial object. Objects from the partial object are cloned to
     * prevent indirect modification later. But this protection only
     * extends to Object types - see Options.clone() for caveats.
     *
     * @param full    - A full object to merge keys into.
     * @param partial - A partial object to take keys from.
     */
    static merge<T extends object>(full: T, partial: DeepPartial<T>): void {
        for (const key of Object.keys(partial)) {
            const f = full[key];
            const p = partial[key];

            if (isObject(f) && isObject(p)) {
                this.merge(f, p);
            }
            else if (isObject(p)) {
                full[key] = this.clone(p);
            }
            else {
                full[key] = p;
            }
        }
    }
}
