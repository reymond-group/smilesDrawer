import type Edge   from './Edge';
import type Vertex from './Vertex';

/**
 * Select aromatic bonds to draw as double, without changing the molecular graph.
 * Return null for the entire drawing if any atom is unsupported or unmatched.
 */
export default function kekulize({vertices, edges}: {vertices: Vertex[], edges: Edge[]}): Set<number> | null {
    if (!vertices.some(v => v.value.isPartOfAromaticRing)) return null;

    const degree = new Uint32Array(vertices.length);
    const exocyclicDouble = new Set<number>();
    for (const {sourceId, targetId, bondType, isPartOfAromaticRing} of edges) {
        if (bondType === '.') continue;
        if (isPartOfAromaticRing && bondType !== '-' && bondType !== ':') return null;
        if (bondType === ':' && !isPartOfAromaticRing) return null;

        for (const id of [sourceId, targetId]) {
            if (!vertices[id].value.isPartOfAromaticRing) continue;
            degree[id]++;
            if (bondType === '=') {
                if (exocyclicDouble.has(id)) return null;
                exocyclicDouble.add(id);
            }
            else if (!['-', ':', '/', '\\'].includes(bondType)) return null;
        }
    }

    // Only atoms needing one more bond participate in the matching. Pyrrolic
    // nitrogens, neutral O/S and carbons with an exocyclic double do not.
    const adj: number[][] = new Array(vertices.length);
    const required: number[] = [];
    for (const {id, value: atom} of vertices) {
        const {element, bracket} = atom;
        if (element === 'se' || element === 'as') return null;
        if (!atom.isPartOfAromaticRing) continue;
        if (bracket?.chirality) return null;

        const charge = bracket?.charge ?? 0;
        const valence = degree[id] + (bracket?.hcount ?? 0);
        if (degree[id] < 2 || valence > 3) return null;
        if (exocyclicDouble.has(id)) {
            if (element !== 'C' || charge !== 0 || valence !== 3) return null;
            continue;
        }

        if (element === 'N') {
            if (charge === -1 && valence === 2) continue;
            if (charge === 0 && valence === 3) continue;
            if (charge !== 0 && charge !== 1) return null;
        }
        else if (element === 'O' || element === 'S') {
            if (valence !== 2) return null;
            if (charge === 0) continue;
            if (charge !== 1) return null;
        }
        else if (element !== 'C' || charge !== 0) return null;

        required.push(id);
        adj[id] = [];
    }
    if (!required.length || required.length % 2) return null;
    for (const {sourceId: a, targetId: b, explicitSingle, bondType} of edges) {
        if (!adj[a] || !adj[b] || explicitSingle || bondType === '.') continue;
        adj[a].push(b);
        adj[b].push(a);
    }

    // Greedy matching usually suffices. Repair any gaps with alternating paths.
    const mate: number[] = Array(vertices.length).fill(-1);
    for (const u of required) {
        if (mate[u] !== -1) continue;
        const v = adj[u].find(i => mate[i] === -1);
        if (v !== undefined) {
            mate[u] = v;
            mate[v] = u;
        }
    }
    for (const u of required) {
        if (mate[u] === -1 && !augment(adj, mate, u)) return null;
    }

    const doubles = new Set<number>();
    for (const edge of edges) {
        if (mate[edge.sourceId] === edge.targetId) doubles.add(edge.id);
    }
    return doubles;
}

// Single-root Edmonds search. Outer vertices are at even distance in the
// alternating tree. parent also stores the route through contracted odd cycles.
function augment(adj: number[][], mate: number[], root: number): boolean {
    const n = adj.length;
    const base = Array.from({length: n}, (_, i) => i);
    const outer = Array(n).fill(false);
    const parent = Array(n).fill(-1);
    const queue = [root];
    outer[root] = true;

    function contract(a: number, b: number) {
        const up = (x: number) => base[parent[mate[x]]];
        const ancestors = new Set<number>();
        for (let x = base[a]; x !== root; x = up(x)) ancestors.add(x);
        let top = base[b];
        while (top !== root && !ancestors.has(top)) top = up(top);

        const cycle = new Set<number>();
        function trace(x: number, previous: number) {
            while (base[x] !== top) {
                cycle.add(base[x]);
                cycle.add(base[mate[x]]);
                parent[x] = previous;
                previous = mate[x];
                x = parent[previous];
            }
        }
        trace(a, b);
        trace(b, a);
        for (let x = 0; x < n; x++) {
            if (!cycle.has(base[x])) continue;
            base[x] = top;
            if (!outer[x]) {
                outer[x] = true;
                queue.push(x);
            }
        }
    }

    for (let i = 0; i < queue.length; i++) {
        const u = queue[i];
        for (const v of adj[u]) {
            if (base[u] === base[v] || mate[u] === v) continue;
            if (outer[v]) {
                contract(u, v);
            }
            else if (parent[v] === -1) {
                parent[v] = u;
                if (mate[v] === -1) {
                    // Flip the path back to the exposed root.
                    for (let x = v; x !== -1;) {
                        const y = parent[x];
                        const next = mate[y];
                        mate[x] = y;
                        mate[y] = x;
                        x = next;
                    }
                    return true;
                }
                outer[mate[v]] = true;
                queue.push(mate[v]);
            }
        }
    }
    return false;
}
