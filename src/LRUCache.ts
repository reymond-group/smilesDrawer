class LRUCacheNode<K, V> {
    key:   K;
    value: V;
    next:  LRUCacheNode<K, V> | null;
    prev:  LRUCacheNode<K, V> | null;

    constructor(key, value, next) {
        this.key   = key;
        this.value = value;
        this.next  = next;
        this.prev  = null;
    }
};

class LRUCacheIterator<K, V, T> implements Iterator<T> {
    node:   LRUCacheNode<K, V> | null;
    getter: (node: LRUCacheNode<K, V>) => T;

    constructor(head: LRUCacheNode<K, V> | null, getter: (node: LRUCacheNode<K, V>) => T) {
        this.node   = head;
        this.getter = getter;
    }

    next(): IteratorResult<T> {
        if (this.node) {
            const value = this.getter(this.node);
            this.node = this.node.next;
            return {value: value, done: false};
        }
        else {
            return {value: undefined, done: true};
        }
    }
};

export default class LRUCache<K, V> {
    static Node     = LRUCacheNode;
    static Iterator = LRUCacheIterator;

    cap:  number;
    map:  Map<K, LRUCacheNode<K, V>>;
    head: LRUCacheNode<K, V> | null;
    tail: LRUCacheNode<K, V> | null;

    constructor(maxSize: number = 100) {
        if (maxSize < 1) {
            throw Error('Cache size must be greater than zero.');
        }

        this.cap  = maxSize;
        this.map  = new Map();
        this.head = null;
        this.tail = null;
    }

    [Symbol.iterator](): LRUCacheIterator<K, V, [K, V]> {
        return this.entries();
    }

    clear() {
        this.map.clear();
        this.head = null;
        this.tail = null;
    }

    delete(key: K): boolean {
        const node = this.map.get(key);
        if (node) {
            if (node.prev) {
                node.prev.next = node.next;
            }
            else {
                this.head = node.next;
            }

            if (node.next) {
                node.next.prev = node.prev;
            }
            else {
                this.tail = node.prev;
            }

            this.map.delete(key);
            return true;
        }

        return false;
    }

    entries(): LRUCacheIterator<K, V, [K, V]> {
        return new LRUCacheIterator(this.head, node => [node.key, node.value]);
    }

    forEach(callback: (value: V, key: K, cache: LRUCache<V, K>) => unknown, thisArg?: unknown) {
        let node = this.head;
        while (node !== null) {
            callback.call(thisArg, node.value, node.key, this);
            node = node.next;
        }
    }

    get(key: K): V | undefined {
        const node = this.map.get(key);
        if (node) {
            this.#promote(node);
            return node.value;
        }
    }

    getOrInsert(key: K, value: V): V {
        const node = this.map.get(key);
        if (node) return node.value;

        this.#insert(key, value);
        return value;
    }

    getOrInstertComputed(key: K, f: (k: K) => V): V {
        const node = this.map.get(key);
        if (node)  return node.value;

        const value = f(key);
        this.#insert(key, value);
        return value;
    }

    has(key: K): boolean {
        return this.map.has(key);
    }

    #insert(key: K, value: V) {
        this.head   = new LRUCacheNode(key, value, this.head);
        this.tail ??= this.head;

        this.map.set(key, this.head);
        if (this.map.size > this.cap) {
            this.map.delete(this.tail.key);
            this.tail = this.tail.prev;
            this.tail.next = null;
        }
    }

    keys(): LRUCacheIterator<K, V, K> {
        return new LRUCacheIterator(this.head, node => node.key);
    }

    get maxSize(): number {
        return this.cap;
    }

    #promote(node: LRUCacheNode<K, V>) {
        if (node.prev) {
            if (node.next) {
                node.next.prev = node.prev;
            }
            else {
                this.tail = node.prev;
                this.tail.next = null;
            }

            node.prev.next = node.next;
            node.prev = null;

            node.next = this.head;
            this.head = node;
        }
    }

    set(key: K, value: V) {
        const node = this.map.get(key);
        if (node) {
            node.value = value;
            this.#promote(node);
        }
        else {
            this.#insert(key, value);
        }

        return this;
    }

    get size(): number {
        return this.map.size;
    }

    values(): LRUCacheIterator<K, V, V> {
        return new LRUCacheIterator(this.head, node => node.value);
    }
}
