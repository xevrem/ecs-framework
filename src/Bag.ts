import { ArrayUtils } from 'evjkit';
import {
  isOptional,
  isSome,
  isSomeish,
  type None,
  none,
  type Optional,
  type Optionalish,
  optional,
  some,
} from 'onsreo';

// shared and frozen: empty-slot reads on the hot path allocate nothing; do not mutate or replace with per-call none()
const NONE: None = Object.freeze(none());

export class Bag<T> {
  private _data: Array<Optional<T>> = [];
  /** the length of the last populated non-None (or undefined) element */
  private _length = 0;
  /** the number of populated non-None elements */
  private _count = 0;
  /**
   * the index of the last `Some` slot, or -1 when the bag holds no value.
   * every write keeps it exact
   */
  private _last = -1;

  constructor(capacity = 16) {
    this._data = new Array<Optional<T>>(capacity);
    this._length = 0;
  }

  /**
   * iterator symbol for Bags. yields the value of every populated (`Some`)
   * slot once, in ascending index order, skipping empty slots.
   */
  *[Symbol.iterator](): IterableIterator<T> {
    // read `this._data` fresh on each step, as `grow` replaces the array
    for (let i = 0; i < this._data.length; i++) {
      const item = this._data[i];
      if (isSome(item)) {
        yield item.value;
      }
    }
  }

  /**
   * an iterator over the values of every populated slot of this bag
   * @returns the same iterator as `[Symbol.iterator]()`
   */
  iter(): IterableIterator<T> {
    return this[Symbol.iterator]();
  }

  /**
   * total number indicies the bag contains
   */
  get capacity(): number {
    return this._data.length;
  }

  /**
   * are there any populated indexes in this bag
   */
  get isEmpty(): boolean {
    return this._length === 0;
  }

  /**
   * the furthest populated index in this bag
   */
  get length(): number {
    return this._length;
  }

  /**
   * the current count of non-undefined data elements
   */
  get count(): number {
    return this._count;
  }

  /**
   * the base data structure of the bag
   */
  get data(): Array<Optional<T>> {
    return this._data;
  }

  /**
   * the highest index below `start` that holds a `Some`, or -1. `start` is
   * truncated and clamped to `0..capacity`
   */
  lastIndex(start: number): number {
    const end = Math.min(
      Math.max(Math.trunc(start) || 0, 0),
      this._data.length,
    );
    if (end > this._last) return this._last;
    for (let i = end; i--; ) {
      if (isSome(this._data[i])) return i;
    }
    return -1;
  }

  /**
   * return the last populated item
   * @returns the `Some` at the last populated index, or `none()` when the bag is empty
   */
  get last(): Optional<T> {
    return this._last < 0 ? NONE : this._data[this._last];
  }

  /**
   * return the first item
   */
  get first(): Optional<T> {
    const size = this._data.length;
    for (let i = 0; i < size; i++) {
      const item = this.get(i);
      if (isSome(item)) return item;
    }
    return none();
  }

  /**
   * collect all non-`None` values into an array and return
   * @returns an array of all `Some<T>` values.
   */
  collect(): T[] {
    return this._data.reduce<T[]>(
      (acc, item) => (isSome(item) ? ArrayUtils.addItem(acc, item.value) : acc),
      [],
    );
  }

  /**
   * collect all non-`None` value indexes into an array and return
   * @returns an array of all populated index values, i.e., `number[]`.
   */
  populated(): number[] {
    return this._data.reduce<number[]>(
      (acc, item, index) =>
        isSome(item) ? ArrayUtils.addItem(acc, index) : acc,
      [],
    );
  }

  /**
   * perform a functional `forEach` operation on this bag
   * @param args args the standard `forEach` arguments
   * @param [context] the optional context to use
   */
  forEach(
    args: (item: Optional<T>, index: number, array: Array<Optional<T>>) => void,
    context?: Bag<T>,
  ): void {
    this._data.forEach(args, context);
  }

  /**
   * perform a functional `map` operation on this bag
   * @param args args the standard `map` arguments
   * @param [context] the optional context to use
   * @returns the results of the `map` operation
   */
  map(
    args: (
      item: Optional<T>,
      index: number,
      array: Array<Optional<T>>,
    ) => Optional<T>,
    context?: Bag<T>,
  ): Array<Optional<T>> {
    return this._data.map(args, context);
  }

  /**
   * perform a functional `filter` operation on this bag
   * @param args args the standard `filter` arguments
   * @param [context] the optional context to use
   * @returns the results of the `filter` operation
   */
  filter(
    args: (
      item: Optional<T>,
      index: number,
      array: Array<Optional<T>>,
    ) => boolean,
    context?: Bag<T>,
  ): Array<Optional<T>> {
    return this._data.filter(args, context);
  }

  /**
   * perform a functional `reduce` operation on this bag
   * @param args args the standard `reduce` arguments
   * @param init the optional context to use
   * @returns the results of the `reduce` operation
   */
  reduce<V>(
    args: (
      acc: V,
      item: Optional<T>,
      index: number,
      array: Array<Optional<T>>,
    ) => V,
    init: V,
  ): V {
    return this._data.reduce(args, init);
  }

  /**
   * perform a functional `slice` operation on this bag
   * @param start the standard `slice` arguments
   * @param end the optional context to use
   * @returns the results of the `slice` operation
   */
  slice(start?: number, end?: number): Array<Optional<T>> {
    return this._data.slice(start, end);
  }

  some(
    predicate: (
      value: Optional<T>,
      index: number,
      array: Array<Optional<T>>,
    ) => boolean,
  ): boolean {
    return this._data.some(predicate);
  }

  /**
   * gets the item at the specified index
   * @param index the index of the item to retrieve
   * @returns the `Some` at the index, or `none()` when the slot is empty or out of range
   */
  get<U extends T>(index: Optionalish<number>): Optional<U> {
    if (!isSomeish(index)) return NONE as Optional<U>;
    return (this._data[index] ?? NONE) as Optional<U>;
  }

  /**
   * sets the index to the given value. grows the bag if index exceeds capacity.
   * @param index the index to set
   * @param value the value to set. `null`, `undefined`, and `none()` clear the slot.
   * @returns the stored value as an `Optional`, or `none()` when the index is negative
   */
  set(index: number, value: Optionalish<T> | Optional<T>): Optional<T> {
    if (index < 0) {
      return none();
    }
    if (index >= this._data.length) {
      this.grow(index * 2);
    }
    const wrapped = isOptional(value) ? value : optional(value);
    const willBeSome = isSome(wrapped);
    let lastIndexBelow: number | undefined;
    // IF we are setting a valid value larger than the current index
    // THEN update our length
    if (index >= this._length && willBeSome) {
      this._length = index + 1;
    } else if (
      // IF we already are the furthest item
      index === this._length - 1 &&
      // AND we're unassignining it
      !willBeSome
    ) {
      // THEN get the furthest index lower than ours
      lastIndexBelow = this.lastIndex(index);
      this._length = lastIndexBelow + 1;
    }

    const wasSome = isSome(this._data[index]);
    if (!wasSome && willBeSome) this._count += 1;
    if (wasSome && !willBeSome) this._count -= 1;
    if (willBeSome && index > this._last) {
      this._last = index;
    } else if (!willBeSome && index === this._last) {
      lastIndexBelow ??= this.lastIndex(index);
      this._last = lastIndexBelow;
    }
    this._data[index] = wrapped;
    return wrapped;
  }

  /**
   * adds the given element to the end of the bags contents
   * @param element the element to add
   * @returns the index of the added element, or -1 when the element is `none()`
   */
  add(element: T | Optional<T>): number {
    if (isOptional(element) && !isSome(element)) return -1;
    if (this._length >= this._data.length) {
      this.grow();
    }
    const index = this._length;
    if (isOptional(element)) {
      this._data[this._length] = element;
    } else {
      this._data[this._length] = some(element);
    }
    this._length++;
    this._count += 1;
    if (isSome(this._data[index])) {
      if (index > this._last) this._last = index;
    } else if (index === this._last) {
      this._last = this.lastIndex(index);
    }
    return index;
  }

  /**
   * adds the given bag to this one
   * @param bag the bad to add
   */
  addBag(bag: Bag<T>): void {
    for (let i = 0; bag.length > i; i++) {
      const item = bag.get(i);
      if (isSome(item)) this.add(item);
    }
  }

  /**
   * sets each defined item of the bag into this one
   * @param bag - the bag to set with
   */
  setBag(bag: Bag<T>): void {
    for (let i = bag.length; i--; ) {
      const item = bag.get(i);
      // only set the item if it exists
      if (isSome(item)) this.set(i, item);
    }
  }

  /**
   * clears the contents of the bag
   */
  clear(): void {
    this._data = new Array(this._data.length);
    this._length = 0;
    this._count = 0;
    this._last = -1;
  }

  /**
   * checks if an element with the given id is populated
   */
  has(id: number): boolean {
    if (id < 0 || id > this._length) return false;
    return isSome(this._data[id]);
  }

  /**
   * checks if the bag contains the given element
   * @param element the element to check
   * @param [compare] the optional comparator function to use
   * @returns `true` if found, `false` if not
   */
  contains(
    element: T,
    compare = (a: T, b: Optional<T>) => isSome(b) && a === b.value,
  ): boolean {
    for (let i = this._length; i--; ) {
      if (compare(element, this._data[i])) return true;
    }
    return false;
  }

  /**
   * check if an element exists within the bag via strict equals (`===`) on
   * the stored value
   * @param element the element to check
   * @param fromIndex the optional starting index. as with
   * `Array.prototype.includes`, a fractional value is truncated, `NaN` is
   * treated as 0, and a negative value counts from the end of the data array
   * (its `capacity`, not the last populated index) and is clamped to 0
   * @returns `true` if found, `false` if not
   */
  includes(element: T, fromIndex = 0): boolean {
    const n = Math.trunc(fromIndex) || 0;
    const start = n < 0 ? Math.max(this._data.length + n, 0) : n;
    for (let i = start; i < this._data.length; i++) {
      const item = this._data[i];
      if (isSome(item) && item.value === element) return true;
    }
    return false;
  }

  /**
   * removes the specified element from the bag
   * @param element the element to remove
   * @returns the removed element, or `none()` if no element was found
   */
  remove(element: T | Optional<T>): Optional<T> {
    let index: number = -1;
    if (isOptional(element)) {
      index = this._data.findIndex(
        (el) => isSome(el) && isSome(element) && el.value === element.value,
      );
    } else {
      // index = this._data.indexOf(some(element));
      index = this._data.findIndex((el) => isSome(el) && el.value === element);
    }
    return this.removeAt(index);
  }

  /**
   * removes the element at the specified index
   * @param index the index for the element to remove
   * @returns the removed element, or `none()` if the slot was empty or out of range
   */
  removeAt(index: number): Optional<T> {
    if (index < this._data.length && index >= 0) {
      const item = this._data[index] ?? NONE;
      const lastIndex = this._last;
      const last = this.removeLast();
      // IF we removed the last slot itself THEN there is nothing to move back
      if (index !== lastIndex && isSome(last)) this.set(index, last);
      if (this._length < 0) {
        this._length = 0;
      }
      return item;
    } else {
      return NONE;
    }
  }

  /**
   * remove the element in the last filled position
   * @returns the Optional element (Some if found or None if not)
   */
  removeLast(): Optional<T> {
    if (this._last < 0) {
      this._length = 0;
      return none();
    }
    const item = this._data[this._last];
    // `set` keeps `count` and `_last` in sync, so do not adjust them here
    this.set(this._last, none());
    this._length = this._last + 1;
    return item;
  }

  /**
   * grow the bag to the specified size, so long as it is larger.
   * @param size the size to grow the bag
   */
  grow(size: number = 2 * this._data.length + 1): void {
    if (size <= this._data.length) return;
    this._data = this._data.concat(
      new Array<Optional<T>>(size - this._data.length),
    );
  }
}
