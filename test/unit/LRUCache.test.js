import {describe, it, expect, vi} from 'vitest';
import LRUCache from '../../src/LRUCache.ts';

const DATA = [
    ['i',      1],
    ['ii',     2],
    ['iii',    3],
    ['iv',     4],
    ['v',      5],
    ['vi',     6],
    ['vii',    7],
    ['viii',   8],
    ['ix',     9],
    ['x',     10],
    ['xi',    11],
    ['xii',   12],
    ['xiii',  13],
    ['xiv',   14],
    ['xv',    15],
    ['xvi',   16],
    ['xvii',  17],
    ['xviii', 18],
    ['xix',   19],
    ['xx',    20],
];

// This function adds the first `size` key-value pairs from DATA to the cache in reverse order.
// Iterating over the result will yield the keys in numerical order: i, ii, iii, iv, etc.
function makeCache(size, maxSize = 100) {
    const cache = new LRUCache(maxSize);

    for (let i = size - 1; i >= 0; --i) {
        const k = DATA[i][0];
        const v = DATA[i][1];
        cache.set(k, v);
    }

    return cache;
}

function firstKey(cache) {
    return cache.keys().next().value;
}

function sanityCheck(cache) {
    let prev = null;
    let curr = cache.head;
    let size = 0;

    while (curr !== null) {
        expect(curr.prev).toBe(prev);
        expect(cache.map.get(curr.key)).toBe(curr);

        prev = curr;
        curr = curr.next;
        size = size + 1;
    }

    expect(cache.tail).toBe(prev);
    expect(cache.map.size).toBe(size);
    expect(cache.size).toBe(size);
}

describe('LRUCache', () => {
    describe('constructor()', () => {
        it('should create an empty cache', () => {
            const cache = new LRUCache();
            expect(cache.size).toBe(0);
        });

        it('should accept a maximum size argument', () => {
            const cache = new LRUCache(123);
            expect(cache.maxSize).toBe(123);
        });
    });

    describe('[Symbol.iterator]()', () => {
        it('should defer to the entries() function', () => {
            const cache   = makeCache(3);
            const spy     = vi.spyOn(cache, 'entries');
            const entries = cache.entries();

            // Consume the generator...
            const dummy = [...entries];

            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy).toHaveLastReturnedWith(entries);
        });

        it('should be useable in a for-of loop', () => {
            let cache = makeCache(5);
            let index = 0;

            for (const [k, v] of cache) {
                expect(k).toBe(DATA[index][0]);
                expect(v).toBe(DATA[index][1]);
                index += 1;
            }
        });
    });

    describe('clear()', () => {
        it('should do nothing to an empty cache', () => {
            const cache = new LRUCache();
            expect(cache.size).toBe(0);
            expect([...cache.keys()]).toEqual([]);

            cache.clear();
            expect(cache.size).toBe(0);
            expect([...cache.keys()]).toEqual([]);
        });

        it('should remove all items from a non-empty cache', () => {
            const cache = new LRUCache();
            cache.set(1, 'one');
            expect(cache.size).toBe(1);
            expect([...cache.keys()]).toEqual([1]);

            cache.clear();
            expect(cache.size).toBe(0);
            expect([...cache.keys()]).toEqual([]);

            cache.set(1, 'one');
            cache.set(2, 'two');
            cache.set(3, 'three');
            expect(cache.size).toBe(3);
            expect([...cache.keys()]).toEqual([3, 2, 1]);

            cache.clear();
            expect(cache.size).toBe(0);
            expect([...cache.keys()]).toEqual([]);
        });
    });

    describe('delete()', () => {
        it('should remove an item from the cache', () => {
            const cache = makeCache(3);
            expect(cache.has('ii')).toBe(true);
            expect(cache.size).toBe(3);

            cache.delete('ii');
            expect(cache.has('ii')).toBe(false);
            expect(cache.size).toBe(2);
        });

        it('should return true when removing an existing item', () => {
            const cache  = makeCache(4);
            const result = cache.delete('iii');
            expect(result).toBe(true);
        });

        it('should return false when the item to remove is not present', () => {
            const cache  = makeCache(4);
            const result = cache.delete('SO MYSTERIOUS');
            expect(result).toBe(false);
            expect(cache.size).toBe(4);
        });

        it('should be able to remove the only item', () => {
            const cache = makeCache(1);
            expect(cache.has('i')).toBe(true);
            expect(cache.size).toBe(1);

            cache.delete('i');
            sanityCheck(cache);
            expect(cache.has('i')).toBe(false);
            expect(cache.size).toBe(0);
        });

        it('should correctly remove the head item', () => {
            const cache = makeCache(7);

            for (const key of ['i', 'ii', 'iii', 'iv']) {
                cache.delete(key);
                sanityCheck(cache);
            }

            expect([...cache.keys()]).toEqual(['v', 'vi', 'vii']);
        });

        it('should correctly remove the tail item', () => {
            const cache = makeCache(7);

            for (const key of ['vii', 'vi', 'v', 'iv']) {
                cache.delete(key);
                sanityCheck(cache);
            }

            expect([...cache.keys()]).toEqual(['i', 'ii', 'iii']);
        });

        it('should correctly remove middle items', () => {
            const cache = makeCache(7);

            for (const key of ['iii', 'vi', 'v', 'ii', 'iv']) {
                cache.delete(key);
                sanityCheck(cache);
            }

            expect([...cache.keys()]).toEqual(['i', 'vii']);
        });

        it('should not change the order of other items', () => {
            const cache = makeCache(7);
            expect([...cache.keys()]).toEqual(['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii']);

            cache.delete('vi');
            expect([...cache.keys()]).toEqual(['i', 'ii', 'iii', 'iv', 'v', 'vii']);

            cache.delete('iii');
            expect([...cache.keys()]).toEqual(['i', 'ii', 'iv', 'v', 'vii']);

            cache.delete('i');
            expect([...cache.keys()]).toEqual(['ii', 'iv', 'v', 'vii']);

            cache.delete('ii');
            expect([...cache.keys()]).toEqual(['iv', 'v', 'vii']);

            cache.delete('vii');
            expect([...cache.keys()]).toEqual(['iv', 'v']);

            cache.delete('v');
            expect([...cache.keys()]).toEqual(['iv']);
        });
    });

    describe('entries()', () => {
        it('should return an iterator', () => {
            const cache   = new LRUCache();
            const entries = cache.entries();
            expect(entries).toBeInstanceOf(Iterator);
        });

        it('should iterate items from most recently used to least', () => {
            const cache = new LRUCache();
            cache.set('Earth',   3);
            cache.set('Venus',   2);
            cache.set('Mars',    4);
            cache.set('Mercury', 1);

            expect([...cache.entries()]).toEqual([
                ['Mercury', 1],
                ['Mars',    4],
                ['Venus',   2],
                ['Earth',   3],
            ]);
        });
    });

    describe('forEach()', () => {
        it('should yield items from most recently used to least', () => {
            const cache = new LRUCache();
            cache.set(2, 'The Fair');
            cache.set(3, 'The Great');
            cache.set(4, 'The Terrible');

            let total = 0;
            let ivans = [];
            cache.forEach(function(v, k, c) {
                total += k;
                ivans.push(v);
                expect(c).toBe(cache);
            });

            expect(total).toEqual(9);
            expect(ivans).toEqual(['The Terrible', 'The Great', 'The Fair']);
        });

        it('should accept a custom "this" argument', () => {
            const cache = makeCache(1);
            const magic = Symbol('Magic!');

            cache.forEach(function() {
                expect(this).toBe(magic);
            }, magic);
        });
    });

    describe('get()', () => {
        it('should return the value for a key', () => {
            const cache = makeCache(13);
            const value = cache.get('vii');
            expect(value).toBe(7);
        });

        it('should return undefined if the key is not present', () => {
            const cache = makeCache(9);
            const value = cache.get('spoons');
            expect(value).toBe(undefined);
        });

        it('should promote the key to the head of the cache', () => {
            const cache = makeCache(10);
            expect(firstKey(cache)).toEqual('i');

            cache.get('viii');
            expect(firstKey(cache)).toEqual('viii');
        });
    });

    describe('getOrInsert()', () => {
        it('should return the value for an existing key', () => {
            const cache = makeCache(20);
            const value = cache.getOrInsert('v', 'FIVE');
            expect(value).toBe(5);
        });

        it('should not update the value for an existing key', () => {
            const cache = makeCache(20);
            cache.getOrInsert('vi', 'SIX');

            const value = cache.get('vi');
            expect(value).toBe(6);
        });

        it('should promote an existing key to the head of the cache', () => {
            const cache = makeCache(5);
            expect(firstKey(cache)).toEqual('i');

            cache.getOrInsert('iv', 4);
            expect(firstKey(cache)).toEqual('iv');
        });

        it('should return the given value for a non-existent key', () => {
            const cache = makeCache(2);
            const value = cache.getOrInsert('x', 10);
            expect(value).toBe(10);
        });

        it('should insert the given value for a non-existent key', () => {
            const cache = makeCache(4);
            cache.getOrInsert('vii', 7);

            const value = cache.get('vii');
            expect(value).toBe(7);
        });

        it('should insert new keys at the head of the cache', () => {
            const cache = makeCache(5);
            expect(firstKey(cache)).toEqual('i');

            cache.getOrInsert('vi', 6);
            expect(firstKey(cache)).toEqual('vi');
        });

        it('should remove old values if the cache grows too large', () => {
            const cache = makeCache(3, 3);
            expect(cache.maxSize).toBe(3);
            expect([...cache.keys()]).toEqual(['i', 'ii', 'iii']);

            cache.getOrInsert('iv', 4);
            expect(cache.size).toBe(3);
            expect([...cache.keys()]).toEqual(['iv', 'i', 'ii']);

            cache.getOrInsert('v', 5);
            expect(cache.size).toBe(3);
            expect([...cache.keys()]).toEqual(['v', 'iv', 'i']);
        });
    });

    describe('getOrInsertComputed()', () => {
        it('should return the value for an existing key', () => {
            const cache = makeCache(5);
            const value = cache.getOrInsertComputed('iii', () => 'three');
            expect(value).toBe(3);
        });

        it('should not update the value for an existing key', () => {
            const cache = makeCache(5);
            cache.getOrInsertComputed('iii', () => 'three');

            const value = cache.get('iii');
            expect(value).toBe(3);
        });

        it('should not call the provided function if the key exists', () => {
            const cache = makeCache(5);
            cache.getOrInsertComputed('iii', function() {
                expect.fail('Called the callback function for an existing key!');
            });
        });

        it('should return the computed value for a non-existent key', () => {
            const cache = makeCache(5);
            const value = cache.getOrInsertComputed('xiii', () => 'thirteen');
            expect(value).toEqual('thirteen');
        });

        it('should insert the computed value for a non-existent key', () => {
            const cache = makeCache(5);
            cache.getOrInsertComputed('xiii', () => 13);

            const value = cache.get('xiii');
            expect(value).toBe(13);
        });

        it('should pass the key to the callback function', () => {
            const cache = makeCache(5);
            cache.getOrInsertComputed('xiv', function(key) {
                expect(key).toEqual('xiv');
            });
        });

        it('should remove old values if the cache grows too large', () => {
            const cache = makeCache(3, 3);
            expect(cache.maxSize).toBe(3);
            expect([...cache.keys()]).toEqual(['i', 'ii', 'iii']);

            cache.getOrInsertComputed('iv', () => 4);
            expect(cache.size).toBe(3);
            expect([...cache.keys()]).toEqual(['iv', 'i', 'ii']);

            cache.getOrInsertComputed('v', () => 5);
            expect(cache.size).toBe(3);
            expect([...cache.keys()]).toEqual(['v', 'iv', 'i']);
        });
    });

    describe('has()', () => {
        it('should return true for keys that exist', () => {
            const cache = makeCache(7);
            expect(cache.has('ii')).toBe(true);
            expect(cache.has('vi')).toBe(true);
        });

        it('should return false for keys that do not exist', () => {
            const cache = makeCache(7);
            expect(cache.has('III')).toBe(false);
            expect(cache.has('xii')).toBe(false);
        });
    });

    describe('keys()', () => {
        it('should return an iterator', () => {
            const cache = new LRUCache();
            const keys  = cache.keys();
            expect(keys).toBeInstanceOf(Iterator);
        });

        it('should iterate items from most recently used to least', () => {
            const cache = new LRUCache();
            cache.set('Jupiter', 5);
            cache.set('Saturn',  6);
            cache.set('Uranus',  7);
            cache.set('Neptune', 8);
            cache.set('Pluto',   9);

            expect([...cache.keys()]).toEqual([
                'Pluto',
                'Neptune',
                'Uranus',
                'Saturn',
                'Jupiter',
            ]);
        });
    });

    // This is technically a private member function...
    // But what we're really testing is that promotion works as expected.
    describe('#promote()', () => {
        it('should leave the a single item in place', () => {
            const cache = makeCache(1);
            cache.get('i');

            expect(firstKey(cache)).toEqual('i');
            sanityCheck(cache);
        });

        it('should leave the head item in place', () => {
            const cache = makeCache(5);
            cache.get('i');

            expect(firstKey(cache)).toEqual('i');
            sanityCheck(cache);
        });

        it('should promote items from the middle of the cache', () => {
            const cache = makeCache(5);
            cache.get('iii');

            expect(firstKey(cache)).toEqual('iii');
            sanityCheck(cache);
        });

        it('should promote items from the tail of the cache', () => {
            const cache = makeCache(5);
            cache.get('v');

            expect(firstKey(cache)).toEqual('v');
            sanityCheck(cache);
        });
    });

    describe('set()', () => {
        it('should add new keys to the head of the cache', () => {
            const cache = makeCache(5);
            cache.set('vi', 6);

            expect(cache.get('vi')).toEqual(6);
            expect(firstKey(cache)).toEqual('vi');
        });

        it('should update the values of existing keys', () => {
            const cache = makeCache(5);
            cache.set('ii', 'TWO');

            expect(cache.get('ii')).toEqual('TWO');
        });

        it('should promote updated keys to the head of the cache', () => {
            const cache = makeCache(5);
            expect(firstKey(cache)).toEqual('i');

            cache.set('iii', 'three');
            expect(firstKey(cache)).toEqual('iii');
        });

        it('should return the cache it was called on', () => {
            const cache  = makeCache(5);
            const result = cache.set('vi', 6);
            expect(result).toBe(cache);
        });

        it('should remove old values if the cache grows too large', () => {
            const cache = makeCache(3, 3);
            expect(cache.maxSize).toBe(3);
            expect([...cache.keys()]).toEqual(['i', 'ii', 'iii']);

            cache.set('iv', 4);
            expect(cache.size).toBe(3);
            expect([...cache.keys()]).toEqual(['iv', 'i', 'ii']);

            cache.set('v', 5);
            expect(cache.size).toBe(3);
            expect([...cache.keys()]).toEqual(['v', 'iv', 'i']);
        });
    });

    describe('values()', () => {
        it('should return an iterator', () => {
            const cache  = new LRUCache();
            const values = cache.values();
            expect(values).toBeInstanceOf(Iterator);
        });

        it('should iterate items from most recently used to least', () => {
            const cache = new LRUCache();
            cache.set(3, 'tertiary');
            cache.set(2, 'secondary');
            cache.set(1, 'primary');

            expect([...cache.values()]).toEqual([
                'primary',
                'secondary',
                'tertiary',
            ]);
        });
    });
});
