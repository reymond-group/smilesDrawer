// SSSR.js is the adapter layer between DrawerBase and CycleBasis (Vismara's algortihm) instead of
// a full implementation on its own (previously was Floyd-Warshall algorihtm).

// In short, CycleBasis.js takes an adjacency list indexed for one connected component and returns
// cycles as closed vertex paths [v0, v1, ..., vn, V0].
// This is essentially a shim and could probably be dropped. Since DrawerBase calls SSSR.getRings
// in a dozen places keeping this is probably more stable for now and thus avoiding changing those callers
// TODO: Remove complete SSSR.js and adapt DrawerBase

// To understand why we need both getRings(MCB) and getRingsForLayout(Relevant Cycles) check
// `CycleBasis.js`

import Graph from './Graph';
import {minimumCycleBasis, relevantCycles, matrixToAdjList} from './CycleBasis';

/** A class encapsulating the functionality to find the smallest set of smallest rings in a graph. */
export default class SSSR {
    /**
     * Returns an array containing arrays, each representing a ring from the
     * minimum cycle basis (MCB / SSSR) of the graph.
     *
     * @param graph         - A Graph object.
     * @param _experimental - Whether or not to use experimental SSSR (UNUSED).
     *
     * @returns An array of arrays of vertex ids, each representing a ring.
     */
    static getRings(graph: Graph, _experimental: boolean = false): number[][] {
        return SSSR._findRings(graph, false);
    }

    /**
     * Returns a layout-oriented ring set (relevant cycles).
     *
     * This is the union of all minimum cycle bases — a unique, complete set of
     * minimum-weight cycles that includes all symmetric faces. Use this for
     * depiction; use getRings() for chemistry (aromaticity, ring membership).
     *
     * @param graph         - A Graph object.
     * @param _experimental - Whether or not to use experimental SSSR (UNUSED).
     *
     * @returns An array of arrays of vertex ids, each representing a ring.
     */
    static getRingsForLayout(graph: Graph, _experimental: boolean = false): number[][] {
        return SSSR._findRings(graph, true);
    }

    /**
     * Internal ring finder shared by getRings and getRingsForLayout.
     *
     * @param graph     - A Graph object.
     * @param forLayout - If true, return relevant cycles; otherwise MCB.
     *
     * @returns An array of arrays of vertex ids, each representing a ring.
     */
    static _findRings(graph: Graph, forLayout: boolean): number[][] {
        // Get the adjacency matrix of the graph with all bridges removed
        // this returns one set per connected component (e.g. 1 for benzene and 2 for [Na+].[Cl-])
        const adjacencyMatrix = graph.getComponentsAdjacencyMatrix();
        if (adjacencyMatrix.length === 0) {
            return [];
        }

        // Note: We get the matrix and not a list because that's what Graph.js exposes
        // if (or when) we rewrite Graph we could change it as this code is
        // essentially transforming matrix -> list
        const connectedComponents = Graph.getConnectedComponents(adjacencyMatrix);
        const rings = [];

        for (const component of connectedComponents) {
            // extracts kxk submatrix for just the k vertices in a component
            // the index will be local (0 to N) and not global vertex IDs
            // this becomes relevant later on because DrawerBase cosumes global vertex Ids
            const ccAdjacencyMatrix = graph.getSubgraphAdjacencyMatrix(component);

            // Convert adjacency matrix to adjacency list for Vismara algorithm (neighbor list per vertex)
            // TODO: There's a Graph.getSubgraphAdjacencyList() function - should we use that directly?
            const adjList = matrixToAdjList(ccAdjacencyMatrix);

            // Run the appropriate cycle finder
            const cyclePaths = forLayout
                ? relevantCycles(adjList)
                : minimumCycleBasis(adjList);

            // Convert closed paths to vertex ID arrays, mapping local
            // component indices back to global vertex IDs (DrawerBase needs it)
            for (const path of cyclePaths) {
                // path is closed: [v0, v1, ..., vn, v0]. Extract unique vertices.
                // path is closed because Vismara needs it
                let ring = [];
                for (let k = 0; k < path.length - 1; k++) {
                    ring.push(connectedComponent[path[k]]);
                }
                rings.push(ring);
            }
        }

        return rings;
    }

    /**
     * Creates a printable string from a matrix (2D array).
     *
     * @param matrix - A 2D array.
     *
     * @returns A string representing the matrix.
     */
    static matrixToString(matrix: number[][]): string {
        let str = '';

        for (const row of matrix) {
            str += row.join(' ') + '\n';
        }

        return str;
    }

    /**
     * Checks whether or not two sets are equal (contain the same elements).
     *
     * @param setA - A set.
     * @param setB - A set.
     *
     * @returns A boolean indicating whether or not the two sets are equal.
     */
    static areSetsEqual<T>(setA: Set<T>, setB: Set<T>): boolean {
        if (setA.size !== setB.size) {
            return false;
        }

        for (const element of setA) {
            if (!setB.has(element)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Checks whether or not setA is a superset of setB.
     *
     * @param setA - A set.
     * @param setB - A set.
     *
     * @returns A boolean indicating whether or not setA is a superset of setB.
     */
    static isSupersetOf<T>(setA: Set<T>, setB: Set<T>): boolean {
        if (setA.size < setB.size) {
            return false;
        }

        for (const element of setB) {
            if (!setA.has(element)) {
                return false;
            }
        }

        return true;
    }
}
