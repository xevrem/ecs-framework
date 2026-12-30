import type { Optionalish } from 'onsreo';
import type { Component } from './Component';
import type { EcsInstance } from './EcsInstance';

export function proxify<T extends object>(
  obj: T,
  ecs: EcsInstance,
  ignored: (keyof T)[] = [],
  source: Optionalish<T> = undefined,
) {
  const inner_source = source ? source : obj;

  const modified = (Object.getOwnPropertyNames(obj) as (keyof T)[]).reduce<T>(
    (modified: T, prop: keyof T) => {
      if (ignored.includes(prop)) return modified;
      if (typeof modified[prop] === 'object') {
        modified[prop] = proxify(
          modified[prop] as T,
          ecs,
          ignored,
          inner_source,
        ) as (typeof modified)[keyof T];
      }
      return modified;
    },
    obj,
  );

  return new Proxy(modified, {
    set(target, key, value, _receiver): boolean {
      target[key as keyof T] = value;
      ecs.update(inner_source as Component);
      return true;
    },
  });
}
