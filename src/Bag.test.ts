import { describe, expect, it, rs } from '@rstest/core';
import { isNone, isSome, none, some } from 'onsreo';
import { Bag } from './Bag';

describe('Bag', () => {
  it('should instantiate without crashing', () => {
    const bag = new Bag<number>();
    expect(bag).toBeDefined();
  });

  it('should initialize data and count on creation', () => {
    const bag = new Bag<number>();
    expect(bag.data).toBeDefined();
    expect(bag.data.length).toEqual(16);
    expect(bag.length).toBeDefined();
    expect(bag.length).toEqual(0);
  });

  it('should initialize data to passed capacity', () => {
    const bag = new Bag<number>(32);
    expect(bag.data.length).toEqual(32);
  });

  it('should support various getters', () => {
    const bag = new Bag<number>();
    expect(bag.capacity).toEqual(bag.data.length);
    expect(bag.isEmpty).toEqual(bag.length === 0);
    bag.add(1);
    bag.add(2);
    bag.add(3);
    expect(bag.isEmpty).toBe(false);
    const populatedCount = bag.reduce(
      (acc, item) => (isSome(item) ? acc + 1 : acc),
      0,
    );
    expect(populatedCount).toEqual(3);
    expect(bag.count).toEqual(populatedCount);
    expect(bag.length).toEqual(populatedCount);
  });

  it('should return none for never-set slots', () => {
    const bag = new Bag<number>();
    expect(bag.get(5)).toEqual(none());
  });

  it('should handle forEach', () => {
    expect.assertions(21);
    const bag = new Bag<number>();
    Array(20)
      .fill(1)
      .forEach((i) => {
        bag.add(i);
      });
    expect(bag.length).toEqual(20);
    bag.forEach((foo, i) => {
      i < 20 && isSome(foo) && expect(typeof foo.value).toEqual('number');
      i >= 20 && expect(typeof foo).toEqual('undefined');
    });
  });

  it('should handle map', () => {
    expect.assertions(24);
    const bag = new Bag<number>();
    Array(20)
      .fill(1)
      .forEach((i) => {
        bag.add(i);
      });
    expect(bag.length).toEqual(20);
    expect(bag.capacity).toEqual(33);
    const bar = bag.map((foo, i) => {
      i < 20 && isSome(foo) && expect(typeof foo.value).toEqual('number');
      i >= 20 && expect(typeof foo).toEqual('undefined');
      return foo;
    });
    expect(bar).toBeDefined();
    expect(bar.length).toEqual(33);
  });

  it('should handle filter', () => {
    expect.assertions(3);
    const bag = new Bag<number>();
    Array(20)
      .fill(1)
      .forEach((i) => {
        bag.add(i);
      });
    expect(bag.length).toEqual(20);
    const bar = bag.filter((_, i) => i < 20);
    expect(bar).toBeDefined();
    expect(bar.length).toEqual(20);
  });

  it('should handle reduce', () => {
    expect.assertions(2);
    const bag = new Bag<number>();
    Array(20)
      .fill(1)
      .forEach((i) => {
        bag.add(i);
      });
    expect(bag.length).toEqual(20);
    const bar = bag.reduce(
      (acc, item, i) => (item._some ? acc + i + item.value : acc),
      0,
    );
    expect(bar).toEqual(210);
  });

  it('should set values', () => {
    const bag = new Bag<number>();
    bag.set(2, some(42));
    expect(bag.get(2)).toEqual(some(42));
  });

  it('should increase length when setting a value', () => {
    const bag = new Bag<number>();
    expect(bag.length).toEqual(0);
    bag.set(2, some(42));
    expect(bag.length).toEqual(3);
  });

  it('should decrease length when removing a value', () => {
    const bag = new Bag<number>();
    expect(bag.length).toEqual(0);
    bag.set(2, some(42));
    expect(bag.length).toEqual(3);
    bag.set(2, undefined);
    expect(bag.length).toEqual(0);

    const addedBag = new Bag<number>();
    addedBag.add(1);
    addedBag.add(2);
    expect(addedBag.length).toEqual(2);
    addedBag.removeLast();
    expect(addedBag.length).toEqual(1);
  });

  it('should be able to add elements', () => {
    const bag = new Bag<number>();
    expect(bag.length).toEqual(0);
    expect(bag.get(0)).toEqual(none());
    bag.add(some(42));
    expect(bag.get(0)).toEqual(some(42));
  });

  it('should be able to add bags to bags', () => {
    const bag = new Bag<number>();
    const bag2 = new Bag<number>();
    Array(20)
      .fill(1)
      .map((i) => bag2.add(i));
    expect(bag.length).toEqual(0);
    expect(bag.capacity).toEqual(16);
    bag.addBag(bag2);
    expect(bag.length).toEqual(bag2.length);
    expect(bag.capacity).toEqual(33);
  });

  it('should remove all values on clear', () => {
    const bag = new Bag<number>();
    Array(20)
      .fill(1)
      .map((i) => bag.add(i));
    expect(bag.length).toEqual(20);
    bag.clear();
    expect(bag.length).toEqual(0);
  });

  it('should see if it contains a value', () => {
    const bag = new Bag<number>();
    Array(20)
      .fill(1)
      .map((_, i) => bag.add(some(i)));
    expect(bag.length).toEqual(20);
    expect(bag.contains(10)).toBeTruthy();
  });

  it('should see if it contains a value with custom compare', () => {
    const bag = new Bag<{ [id: string]: number }>();
    Array(20)
      .fill(1)
      .map((_, i) => bag.add(some({ id: i })));
    expect(bag.length).toEqual(20);
    expect(
      bag.contains({ id: 10 }, (a, b) =>
        a && b._some ? a.id === b.value.id : false,
      ),
    ).toBeTruthy();
  });

  it('should be able to remove a specific element', () => {
    const bag = new Bag<{ [id: string]: number }>();
    const elems = Array(20)
      .fill(1)
      .map((_, i) => {
        const elem = { id: i };
        bag.add(elem);
        return elem;
      });
    expect(bag.get(5)).toEqual(some(elems[5]));
    expect(bag.count).toEqual(20);
    const removed = bag.remove(elems[5]);
    expect(removed).toEqual(some(elems[5]));
    expect(bag.get(5)).not.toEqual(elems[5]);
    expect(bag.count).toEqual(19);
    expect(bag.contains(elems[5])).toBeFalsy();
  });

  it('should be able to remove an element at an index', () => {
    const bag = new Bag<{ [id: string]: number }>();
    const elems = Array(20)
      .fill(1)
      .map((_, i) => {
        const elem = { id: i };
        bag.add(some(elem));
        return elem;
      });
    expect(bag.get(5)).toEqual(some(elems[5]));
    expect(bag.length).toEqual(20);
    expect(bag.count).toEqual(20);
    const removed = bag.removeAt(5);
    expect(removed).toEqual(some(elems[5]));
    expect(bag.get(5)).not.toEqual(some(elems[5]));
    expect(bag.length).toEqual(19);
    expect(bag.count).toEqual(19);
    expect(bag.contains(elems[5])).toBeFalsy();
  });

  it('should be able to remove the last element', () => {
    const bag = new Bag<{ [id: string]: number }>();
    const elems = Array(20)
      .fill(1)
      .map((_, i) => {
        const elem = { id: i };
        bag.add(some(elem));
        return elem;
      });
    expect(bag.get(5)).toEqual(some(elems[5]));
    expect(bag.length).toEqual(20);
    expect(bag.get(bag.length - 1)).toEqual(some(elems[19]));
    const removed = bag.removeLast();
    expect(removed).toEqual(some(elems[19]));
    expect(bag.get(bag.length - 1)).not.toEqual(some(elems[19]));
    expect(bag.get(bag.length - 1)).toEqual(some(elems[18]));
  });

  it('should be able to grow the bag', () => {
    const bag = new Bag<number>(16);
    expect(bag.capacity).toEqual(16);
    bag.grow(32);
    expect(bag.capacity).toEqual(32);
  });

  it('should be grow the bag after adding an element beyond data length', () => {
    const bag = new Bag<object>(1);
    expect(bag.length).toEqual(0);
    expect(bag.capacity).toEqual(1);
    bag.add(some({}));
    expect(bag.length).toEqual(1);
    expect(bag.capacity).toEqual(1);
    bag.add(some({}));
    expect(bag.length).toEqual(2);
    expect(bag.capacity).toEqual(3);
    bag.add(some({}));
    bag.add(some({}));
    expect(bag.length).toEqual(4);
    expect(bag.capacity).toEqual(7);
  });

  it('should be grow the bag after setting an element beyond capacity', () => {
    const bag = new Bag<number>(16);
    expect(bag.capacity).toEqual(16);
    bag.set(bag.capacity + 5, some(42));
    expect(bag.capacity).toEqual(2 * (16 + 5));
    expect(bag.get(21)).toEqual(some(42));
  });

  describe('has', () => {
    it('should be true for a populated index', () => {
      const bag = new Bag<number>();
      bag.set(0, some(42));
      expect(bag.has(0)).toBe(true);
    });

    it('should be false for a never-set index', () => {
      const bag = new Bag<number>();
      bag.set(3, some(42));
      expect(bag.has(1)).toBe(false);
    });

    it('should be false for negative and out-of-range indexes', () => {
      const bag = new Bag<number>();
      bag.set(0, some(42));
      expect(bag.has(-1)).toBe(false);
      expect(bag.has(bag.length + 1)).toBe(false);
    });

    it('should be true for a populated index holding a falsy value', () => {
      const bag = new Bag<number>();
      bag.set(0, some(0));
      expect(bag.has(0)).toBe(true);
    });

    it('should be false after unsetting the only entry with undefined', () => {
      const bag = new Bag<number>();
      bag.set(0, 42);
      expect(bag.has(0)).toBe(true);
      bag.set(0, undefined);
      expect(bag.has(0)).toBe(false);
    });

    it('should be false after unsetting a lower index with undefined', () => {
      const bag = new Bag<number>();
      bag.set(2, 1);
      bag.set(5, 2);
      bag.set(2, undefined);
      expect(bag.has(2)).toBe(false);
      expect(bag.has(5)).toBe(true);
    });

    it('should be false after setting an index to none', () => {
      const bag = new Bag<number>();
      bag.set(0, 42);
      bag.set(0, none());
      expect(bag.has(0)).toBe(false);
    });

    it('should be false after unsetting the furthest index', () => {
      const bag = new Bag<number>();
      bag.set(2, 42);
      bag.set(2, undefined);
      expect(bag.has(2)).toBe(false);
    });

    it('should be true again after an unset index is set again', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(0, undefined);
      expect(bag.has(0)).toBe(false);
      bag.set(0, 2);
      expect(bag.has(0)).toBe(true);
    });
  });

  describe('count', () => {
    it('should only decrease once when unsetting twice', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(0, undefined);
      bag.set(0, undefined);
      expect(bag.count).toEqual(0);
    });

    it('should increase when an unset index is set again', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(0, undefined);
      bag.set(0, 2);
      expect(bag.count).toEqual(1);
    });

    it('should not change when setting none on an empty index', () => {
      const bag = new Bag<number>();
      bag.set(0, none());
      expect(bag.count).toEqual(0);
    });

    it('should count a populated index holding a falsy value', () => {
      const bag = new Bag<number>();
      bag.set(0, 0);
      expect(bag.count).toEqual(1);
    });

    it('should track repeated set and unset of the same index', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      expect(bag.count).toEqual(1);
      bag.set(0, undefined);
      expect(bag.count).toEqual(0);
      bag.set(0, 1);
      expect(bag.count).toEqual(1);
      bag.set(0, undefined);
      expect(bag.count).toEqual(0);
    });
  });

  describe('removing the last populated index', () => {
    type Elem = { id: number };
    const makeBag = (size: number) => {
      const bag = new Bag<Elem>();
      const elems = Array.from({ length: size }, (_, id) => {
        const elem = { id };
        bag.add(elem);
        return elem;
      });
      return { bag, elems };
    };

    it('should remove the only element with remove', () => {
      const { bag, elems } = makeBag(1);
      expect(bag.remove(elems[0])).toEqual(some(elems[0]));
      expect(bag.count).toEqual(0);
      expect(bag.has(0)).toBe(false);
      expect(bag.contains(elems[0])).toBe(false);
    });

    it('should remove the only element with removeAt', () => {
      const { bag, elems } = makeBag(1);
      expect(bag.removeAt(0)).toEqual(some(elems[0]));
      expect(bag.count).toEqual(0);
      expect(bag.has(0)).toBe(false);
      expect(bag.contains(elems[0])).toBe(false);
    });

    it('should remove the last of several elements with remove', () => {
      const { bag, elems } = makeBag(3);
      expect(bag.remove(elems[2])).toEqual(some(elems[2]));
      expect(bag.count).toEqual(2);
      expect(bag.has(2)).toBe(false);
      expect(bag.contains(elems[2])).toBe(false);
    });

    it('should remove the last of several elements with removeAt', () => {
      const { bag, elems } = makeBag(3);
      expect(bag.removeAt(2)).toEqual(some(elems[2]));
      expect(bag.count).toEqual(2);
      expect(bag.has(2)).toBe(false);
      expect(bag.contains(elems[2])).toBe(false);
    });

    it('should move the last element into a removed earlier slot', () => {
      const { bag, elems } = makeBag(3);
      expect(bag.removeAt(0)).toEqual(some(elems[0]));
      expect(bag.count).toEqual(2);
      expect(bag.has(0)).toBe(true);
      expect(bag.get(0)).toEqual(some(elems[2]));
    });

    it('should move the remaining element into slot 0 after removing the last element', () => {
      const { bag, elems } = makeBag(3);
      bag.remove(elems[2]);
      bag.remove(elems[0]);
      expect(bag.count).toEqual(1);
      expect(bag.has(0)).toBe(true);
      expect(bag.get(0)).toEqual(some(elems[1]));
      expect(bag.has(1)).toBe(false);
      expect(bag.contains(elems[1])).toBe(true);
    });
  });

  describe('last index', () => {
    const expectLastIndexConsistent = (bag: Bag<number>) => {
      const populated = bag.populated();
      const expected =
        populated.length > 0 ? populated[populated.length - 1] : -1;
      expect(bag.lastIndex(bag.capacity)).toEqual(expected);
    };

    it('should not throw when unsetting the furthest slot after a lastIndex call', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(1, 2);
      bag.set(2, 3);
      bag.lastIndex(3);
      expect(() => bag.set(2, undefined)).not.toThrow();
      expect(bag.length).toEqual(2);
      expectLastIndexConsistent(bag);
    });

    it('should respect start after the last index is cached', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(1, 2);
      bag.set(2, 3);
      bag.lastIndex(3);
      expect(bag.lastIndex(2)).toEqual(1);
    });

    it('should not raise the last index when unsetting a never-set slot', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.lastIndex(bag.capacity);
      bag.set(5, undefined);
      expect(bag.lastIndex(bag.capacity)).toEqual(0);
    });

    it('should leave length and count at 1 after two removeLast calls on three elements', () => {
      const bag = new Bag<number>();
      bag.add(1);
      bag.add(2);
      bag.add(3);
      bag.removeLast();
      bag.removeLast();
      expect(bag.length).toEqual(1);
      expect(bag.count).toEqual(1);
      expectLastIndexConsistent(bag);
    });

    it('should end empty after removeLast on a bag with holes', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(2, 3);
      bag.removeLast();
      bag.removeLast();
      bag.removeLast();
      expect(bag.length).toEqual(0);
      expect(bag.count).toEqual(0);
      expect(bag.isEmpty).toBe(true);
    });

    it('should return none and keep length 0 for removeLast on an empty bag', () => {
      const bag = new Bag<number>();
      expect(bag.removeLast()).toEqual(none());
      expect(bag.length).toEqual(0);
      expect(bag.count).toEqual(0);
    });

    it('should remove the new value after clear', () => {
      const bag = new Bag<number>();
      bag.add(1);
      bag.add(2);
      bag.clear();
      bag.add(9);
      expect(bag.removeLast()).toEqual(some(9));
      expect(bag.count).toEqual(0);
      expectLastIndexConsistent(bag);
    });

    it('should not write to the console on remove', () => {
      const logSpy = rs.spyOn(console, 'log').mockImplementation(() => {});
      try {
        const bag = new Bag<number>();
        bag.add(1);
        bag.remove(1);
        expect(logSpy).not.toHaveBeenCalled();
      } finally {
        logSpy.mockRestore();
      }
    });

    it('should stay consistent after add and set with values and unsets', () => {
      const bag = new Bag<number>();
      bag.add(1);
      expectLastIndexConsistent(bag);
      bag.add(2);
      bag.add(3);
      expectLastIndexConsistent(bag);
      bag.set(1, undefined);
      expectLastIndexConsistent(bag);
      bag.set(5, 6);
      expectLastIndexConsistent(bag);
      bag.set(5, none());
      expectLastIndexConsistent(bag);
      bag.set(2, undefined);
      expectLastIndexConsistent(bag);
    });

    it('should stay consistent after add of none (no-op)', () => {
      const bag = new Bag<number>();
      bag.add(1);
      const lengthBefore = bag.length;
      const result = bag.add(none());
      expect(result).toBe(-1);
      expect(bag.count).toBe(1);
      expect(bag.length).toBe(1);
      expect(bag.collect()).toEqual([1]);
      expect(bag.data[lengthBefore]).toBeUndefined();
      expectLastIndexConsistent(bag);
    });

    it('should stay consistent after removeAt of an early slot', () => {
      const bag = new Bag<number>();
      bag.add(1);
      bag.add(2);
      bag.add(3);
      bag.removeAt(0);
      expectLastIndexConsistent(bag);
    });

    it('should stay consistent after removing the last element', () => {
      const bag = new Bag<number>();
      bag.add(1);
      bag.add(2);
      bag.add(3);
      bag.remove(3);
      expectLastIndexConsistent(bag);
    });

    it('should return -1 for a negative, NaN, or zero start without hanging', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      expect(bag.lastIndex(-1)).toEqual(-1);
      expect(bag.lastIndex(Number.NaN)).toEqual(-1);
      expect(bag.lastIndex(0)).toEqual(-1);
      expect(new Bag<number>().lastIndex(-1)).toEqual(-1);
    });

    it('should return the last populated index for a start past capacity', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(3, 2);
      expect(bag.lastIndex(bag.capacity + 10)).toEqual(3);
    });

    it('should return the highest populated index below start', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(3, 2);
      expect(bag.lastIndex(3)).toEqual(0);
      expect(bag.lastIndex(4)).toEqual(3);
    });

    it('should truncate a fractional start', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(1, 2);
      bag.set(2, 3);
      expect(bag.lastIndex(2.5)).toEqual(1);
    });

    it('should leave an empty bag unchanged for removeAt', () => {
      const bag = new Bag<number>();
      bag.removeAt(3);
      expect(bag.length).toEqual(0);
      expect(bag.isEmpty).toBe(true);
      expectLastIndexConsistent(bag);
    });
  });

  describe('iterator', () => {
    it('should visit every element, including the last', () => {
      const bag = new Bag<number>();
      bag.add(1);
      bag.add(2);
      bag.add(3);
      expect([...bag]).toEqual([1, 2, 3]);
    });

    it('should visit a single element bag', () => {
      const bag = new Bag<number>();
      bag.add(7);
      expect([...bag]).toEqual([7]);
    });

    it('should not throw on an empty bag', () => {
      const bag = new Bag<number>();
      expect(() => [...bag]).not.toThrow();
      expect([...bag]).toEqual([]);
    });

    it('should skip never-set slots', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(2, 3);
      expect([...bag]).toEqual([1, 3]);
    });

    it('should skip cleared slots', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(1, 2);
      bag.set(0, undefined);
      expect([...bag]).toEqual([2]);
    });

    it('should yield falsy values held by Some slots', () => {
      const bag = new Bag<number | string | boolean>();
      bag.add(0);
      bag.add('');
      bag.add(false);
      expect([...bag]).toEqual([0, '', false]);
    });

    it('should see the same values with for...of as with spread', () => {
      const bag = new Bag<number>();
      bag.add(1);
      bag.add(2);
      bag.add(3);
      const seen: number[] = [];
      for (const value of bag) {
        seen.push(value);
      }
      expect(seen).toEqual([...bag]);
    });

    it('should visit an element appended once during iteration', () => {
      const bag = new Bag<number>(2);
      bag.add(1);
      bag.add(2);
      const seen: number[] = [];
      let appended = false;
      for (const value of bag) {
        seen.push(value);
        if (!appended) {
          appended = true;
          bag.add(99);
        }
      }
      expect(seen).toEqual([1, 2, 99]);
      expect(bag.capacity).toBeGreaterThan(2);
    });
  });

  describe('iter', () => {
    it('should return an iterator', () => {
      const bag = new Bag<number>();
      bag.add(1);
      expect(bag.iter().next()).toEqual({ value: 1, done: false });
    });

    it('should produce the same values as the bag itself', () => {
      const bag = new Bag<number>();
      bag.add(1);
      bag.add(2);
      bag.add(3);
      expect([...bag.iter()]).toEqual([...bag]);
    });

    it('should finish at once on an empty bag', () => {
      expect(new Bag<number>().iter().next().done).toBe(true);
    });
  });

  describe('includes', () => {
    it('should find an added number', () => {
      const bag = new Bag<number>();
      bag.add(5);
      expect(bag.includes(5)).toBe(true);
    });

    it('should find the same object reference', () => {
      const bag = new Bag<{ id: number }>();
      const elem = { id: 1 };
      bag.add(elem);
      expect(bag.includes(elem)).toBe(true);
    });

    it('should find a falsy value', () => {
      const bag = new Bag<number>();
      bag.add(0);
      expect(bag.includes(0)).toBe(true);
    });

    it('should find an element stored with set', () => {
      const bag = new Bag<string>();
      bag.set(3, 'x');
      expect(bag.includes('x')).toBe(true);
    });

    it('should find an element with a fromIndex at or before its slot', () => {
      const bag = new Bag<string>();
      bag.set(3, 'x');
      expect(bag.includes('x', 0)).toBe(true);
      expect(bag.includes('x', 3)).toBe(true);
    });

    it('should find an element with a negative fromIndex that reaches its slot', () => {
      const bag = new Bag<string>();
      bag.set(3, 'x');
      expect(bag.includes('x', -bag.capacity)).toBe(true);
      expect(bag.includes('x', -(bag.capacity - 3))).toBe(true);
    });

    it('should truncate a fractional fromIndex', () => {
      const bag = new Bag<number>();
      bag.set(2, 5);
      expect(bag.includes(5, 1.5)).toBe(true);
    });

    it('should treat a NaN fromIndex as 0', () => {
      const bag = new Bag<number>();
      bag.set(2, 5);
      expect(bag.includes(5, Number.NaN)).toBe(true);
    });

    it('should not match undefined against empty slots', () => {
      const bag = new Bag<number | undefined>();
      bag.set(2, 1);
      expect(bag.includes(undefined)).toBe(false);
    });

    it('should not find anything in an empty bag', () => {
      expect(new Bag<number>().includes(1)).toBe(false);
    });

    it('should not find an absent value', () => {
      const bag = new Bag<number>();
      bag.add(1);
      expect(bag.includes(2)).toBe(false);
    });

    it('should not find an equal but different object', () => {
      const bag = new Bag<{ id: number }>();
      bag.add({ id: 1 });
      expect(bag.includes({ id: 1 })).toBe(false);
    });

    it('should not find a cleared slot', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(1, 2);
      bag.set(0, undefined);
      expect(bag.includes(1)).toBe(false);
    });

    it('should not find an element with a fromIndex after its slot', () => {
      const bag = new Bag<string>();
      bag.set(3, 'x');
      expect(bag.includes('x', 4)).toBe(false);
    });

    it('should not find an element with a fromIndex past the capacity', () => {
      const bag = new Bag<string>();
      bag.set(3, 'x');
      expect(bag.includes('x', bag.capacity)).toBe(false);
      expect(bag.includes('x', bag.capacity + 10)).toBe(false);
    });

    it('should count a negative fromIndex from the end of the capacity', () => {
      const bag = new Bag<string>();
      bag.set(0, 'x');
      // capacity is 16 by default, so -1 reads only the last data slot
      expect(bag.includes('x', -1)).toBe(false);
    });
  });

  describe('none() handling', () => {
    // RED: fails before the fix
    it('set(i, none()) shrinks length when unsetting the furthest populated slot', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(1, 2);
      bag.set(2, 3);
      bag.set(2, none());
      expect(bag.length).toBe(2);
      expect(bag.count).toBe(2);
      expect(isNone(bag.get(2))).toBe(true);
    });

    // RED: fails before the fix
    it('set(i, none()) on an empty bag does not grow length', () => {
      const bag = new Bag<number>();
      bag.set(3, none());
      expect(bag.length).toBe(0);
      expect(bag.count).toBe(0);
      expect(bag.has(3)).toBe(false);
      expect(bag.isEmpty).toBe(true);
      expect(bag.lastIndex(bag.capacity)).toBe(-1);
    });

    // RED: fails before the fix
    it('set(i, none()) beyond length on a nonempty bag preserves existing state', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      const lengthBefore = bag.length;
      const countBefore = bag.count;
      const lastBefore = bag.lastIndex(bag.capacity);
      bag.set(3, none());
      expect(bag.length).toBe(lengthBefore);
      expect(bag.count).toBe(countBefore);
      expect(bag.lastIndex(bag.capacity)).toBe(lastBefore);
      expect(bag.has(3)).toBe(false);
      expect(bag.isEmpty).toBe(false);
    });

    // RED: fails before the fix
    it('set(i, 0) grows length and has(i) returns true', () => {
      const bag = new Bag<number>();
      bag.set(3, 0);
      expect(bag.length).toBe(4);
      expect(bag.has(3)).toBe(true);
      expect(bag.count).toBe(1);
    });

    // RED: fails before the fix
    it("set(i, '') grows length and has(i) returns true", () => {
      const bag = new Bag<string>();
      bag.set(2, '');
      expect(bag.length).toBe(3);
      expect(bag.has(2)).toBe(true);
    });

    // RED: fails before the fix
    it('first returns the first Some slot when a cleared none() slot precedes it', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(1, 2);
      bag.set(0, none());
      const first = bag.first;
      expect(isSome(first)).toBe(true);
      if (isSome(first)) expect(first.value).toBe(2);
    });

    // RED: fails before the fix
    it('setBag skips none() slots, preserving existing target values', () => {
      const source = new Bag<number>();
      source.set(0, 1);
      source.set(1, none());
      source.set(2, 3);
      const target = new Bag<number>();
      target.set(0, 10);
      target.set(1, 20);
      target.set(2, 30);
      target.setBag(source);
      const slot0 = target.get(0);
      const slot1 = target.get(1);
      const slot2 = target.get(2);
      // index 0: source has some(1), overwrites target's 10
      expect(isSome(slot0)).toBe(true);
      if (isSome(slot0)) expect(slot0.value).toBe(1);
      // index 1: source has none(), should NOT overwrite target's 20
      expect(isSome(slot1)).toBe(true);
      if (isSome(slot1)) expect(slot1.value).toBe(20);
      // index 2: source has some(3), overwrites target's 30
      expect(isSome(slot2)).toBe(true);
      if (isSome(slot2)) expect(slot2.value).toBe(3);
    });

    // RED: fails before the fix
    it('add(none()) leaves count, length, slots, and lastIndex unchanged, returns -1', () => {
      const bag = new Bag<number>();
      bag.add(1);
      bag.add(2);
      const countBefore = bag.count;
      const lengthBefore = bag.length;
      const lastBefore = bag.lastIndex(bag.capacity);
      const result = bag.add(none());
      expect(result).toBe(-1);
      expect(bag.count).toBe(countBefore);
      expect(bag.length).toBe(lengthBefore);
      expect(bag.lastIndex(bag.capacity)).toBe(lastBefore);
      expect(bag.collect()).toEqual([1, 2]);
      expect(bag.data[lengthBefore]).toBeUndefined();
    });

    // RED: fails before the fix
    it('add(none()) is a no-op on a bag with holes', () => {
      const bag = new Bag<number>();
      bag.set(3, 10);
      bag.add(20);
      const countBefore = bag.count;
      const lengthBefore = bag.length;
      const result = bag.add(none());
      expect(result).toBe(-1);
      expect(bag.count).toBe(countBefore);
      expect(bag.length).toBe(lengthBefore);
      expect(bag.collect()).toEqual([10, 20]);
      expect(bag.data[lengthBefore]).toBeUndefined();
    });

    // RED: fails before the fix
    it('addBag with mixed source copies only Some slots', () => {
      const source = new Bag<number>();
      source.set(0, 1);
      source.set(1, none());
      source.set(3, 4);
      // index 2 is a never-set hole
      const target = new Bag<number>();
      target.addBag(source);
      expect(target.count).toBe(2);
      expect(target.collect()).toEqual([1, 4]);
    });

    // CONTROL: may already pass before the fix
    it('set(i, none()) on a populated non-furthest slot keeps length, decrements count', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(1, 2);
      bag.set(2, 3);
      bag.set(0, none());
      expect(bag.length).toBe(3);
      expect(bag.count).toBe(2);
      expect(isNone(bag.get(0))).toBe(true);
    });

    // CONTROL: may already pass before the fix
    it('first returns none() when all slots are cleared', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(0, none());
      expect(isNone(bag.first)).toBe(true);
    });

    // Compile-time RED: tsc must fail on the null argument before the fix
    it('set(i, null) clears the slot', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(0, null);
      expect(isNone(bag.get(0))).toBe(true);
      expect(bag.count).toBe(0);
      expect(bag.length).toBe(0);
    });
  });

  describe('empty slots', () => {
    // RED: fails before the fix
    it('get returns none() for a never-set slot inside length', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(2, 3);
      expect(bag.get(1)).toEqual(none());
    });

    // RED: fails before the fix
    it('get returns none() for an index past capacity', () => {
      const bag = new Bag<number>(4);
      expect(bag.get(100)).toEqual(none());
    });

    // RED: fails before the fix
    it('get returns none() for a negative index', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      expect(bag.get(-1)).toEqual(none());
    });

    // RED: fails before the fix
    it('get returns none() for a slot after clear()', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.clear();
      expect(bag.get(0)).toEqual(none());
    });

    // RED: fails before the fix
    it('last returns none() on a new bag', () => {
      const bag = new Bag<number>();
      expect(bag.last).toEqual(none());
    });

    // RED: fails before the fix
    it('last returns none() after the last value is removed with removeLast', () => {
      const bag = new Bag<number>();
      bag.add(1);
      bag.removeLast();
      expect(bag.last).toEqual(none());
    });

    // RED: fails before the fix
    it('removeAt returns none() for an in-range never-set slot', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(2, 3);
      expect(bag.removeAt(1)).toEqual(none());
    });

    // RED: fails before the fix
    it('removeAt returns none() on an empty bag', () => {
      const bag = new Bag<number>();
      expect(bag.removeAt(0)).toEqual(none());
    });

    // RED: fails before the fix (today both calls return undefined, same reference, frozen)
    it('get on two different never-set holes returns the same frozen none() reference', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(3, 4);
      const a = bag.get(1);
      const b = bag.get(2);
      expect(a).toEqual(none());
      expect(b).toEqual(none());
      expect(a).toBe(b);
      expect(Object.isFrozen(a)).toBe(true);
    });

    // Characterization: passes before and after
    it('get returns none() for a slot cleared with set(i, undefined)', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(0, undefined);
      expect(bag.get(0)).toEqual(none());
    });

    // Characterization: passes before and after
    it('get returns none() for get(undefined) and get(null)', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      expect(bag.get(undefined)).toEqual(none());
      expect(bag.get(null)).toEqual(none());
    });

    // Characterization: passes before and after
    it('get returns the stored Some for a populated slot', () => {
      const bag = new Bag<number>();
      bag.set(0, 42);
      expect(bag.get(0)).toEqual(some(42));
    });

    // Characterization: passes before and after
    it('last returns the Some at the last populated index', () => {
      const bag = new Bag<number>();
      bag.set(0, 1);
      bag.set(2, 3);
      expect(bag.last).toEqual(some(3));
    });
  });
});
