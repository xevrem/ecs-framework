import { beforeEach, describe, expect, it, rs } from '@rstest/core';
import { isErr, isOk, isSome, none, some } from 'onsreo';
import { Component } from './Component';
import { EcsInstance } from './EcsInstance';
import { EntityBuildError, type EntityBuilder } from './EntityBuilder';

describe('EntityBuilder', () => {
  class Foo extends Component {}
  class Bar extends Component {}
  class Baz extends Component {}
  class Qux extends Component {}

  let ecs: EcsInstance;

  beforeEach(() => {
    Foo.type = -1;
    Bar.type = -1;
    Baz.type = -1;
    Qux.type = -1;
    ecs = new EcsInstance();
    ecs.registerComponent(Foo);
    ecs.registerComponent(Bar);
    ecs.registerComponent(Baz);
    ecs.registerComponent(Qux);
  });

  it('builds an entity with its component without an init callback', () => {
    const foo = new Foo();
    const result = ecs.create().add(foo).build();

    expect(isOk(result)).toBe(true);
    if (!isOk(result)) return;

    ecs.resolveEntities();
    const stored = ecs.componentManager.getComponent(result.value, Foo);
    expect(isSome(stored)).toBe(true);
    if (isSome(stored)) expect(stored.value).toBe(foo);
  });

  it('runs init once before component callbacks', () => {
    const calls: string[] = [];
    const result = ecs
      .create()
      .init((builder) => {
        calls.push('init');
        return builder;
      })
      .addWith(() => {
        calls.push('component');
        return new Foo();
      })
      .addMaybeWith(() => {
        calls.push('maybe');
        return none();
      })
      .build();

    expect(isOk(result)).toBe(true);
    expect(calls).toEqual(['init', 'component', 'maybe']);
  });

  it('adds raw and present optional components and skips none', () => {
    const foo = new Foo();
    const bar = new Bar();
    const baz = new Baz();
    const result = ecs
      .create()
      .addMaybe(some(foo))
      .addMaybe(none())
      .addMaybeWith(() => some(bar))
      .addMaybeWith(() => none())
      .addWith(() => baz)
      .build();

    expect(isOk(result)).toBe(true);
    if (!isOk(result)) return;

    const entity = result.value;
    const storedFoo = ecs.componentManager.getComponent(entity, Foo);
    const storedBar = ecs.componentManager.getComponent(entity, Bar);
    const storedBaz = ecs.componentManager.getComponent(entity, Baz);
    if (isSome(storedFoo)) expect(storedFoo.value).toBe(foo);
    if (isSome(storedBar)) expect(storedBar.value).toBe(bar);
    if (isSome(storedBaz)) expect(storedBaz.value).toBe(baz);
    expect(isSome(storedFoo)).toBe(true);
    expect(isSome(storedBar)).toBe(true);
    expect(isSome(storedBaz)).toBe(true);
    expect(isSome(ecs.componentManager.getComponent(entity, Qux))).toBe(false);
  });

  it('skips unset and none component slots during build', () => {
    const foo = new Foo();
    const qux = new Qux();
    const builder = ecs.create().add(foo).add(qux);
    builder.component_def.set(Baz.type, none());

    const result = builder.build();

    expect(isOk(result)).toBe(true);
    if (!isOk(result)) return;

    const entity = result.value;
    expect(ecs.componentManager.getComponent(entity, Foo)).toEqual(some(foo));
    expect(ecs.componentManager.getComponent(entity, Qux)).toEqual(some(qux));
    expect(isSome(ecs.componentManager.getComponent(entity, Bar))).toBe(false);
    expect(isSome(ecs.componentManager.getComponent(entity, Baz))).toBe(false);
  });

  it('gets an added component as an ok result', () => {
    const foo = new Foo();
    const result = ecs.create().add(foo).get(Foo);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) expect(result.value).toBe(foo);
  });

  it('returns err for missing raw and none component slots', () => {
    const builder = ecs.create();
    const rawHole = builder.get(Foo);
    expect(isErr(rawHole)).toBe(true);
    if (isErr(rawHole)) {
      expect(rawHole.value).toBeInstanceOf(EntityBuildError);
    }

    builder.component_def.set(Foo.type, none());
    const noneSlot = builder.get(Foo);
    expect(isErr(noneSlot)).toBe(true);
    if (isErr(noneSlot)) {
      expect(noneSlot.value).toBeInstanceOf(EntityBuildError);
    }
  });

  it('gets stored data including non-nullish falsy values', () => {
    const symbolKey = Symbol('data');
    const builder = ecs
      .create()
      .insertData('zero', 0)
      .insertData('false', false)
      .insertData('empty', '')
      .insertData(symbolKey, 'symbol');
    const entries = [
      ['zero', 0],
      ['false', false],
      ['empty', ''],
      [symbolKey, 'symbol'],
    ] as const;

    for (const [key, value] of entries) {
      const result = builder.getData(key);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) expect(result.value).toBe(value);
    }
  });

  it('returns err for missing and nullish data without throwing', () => {
    const builder = ecs
      .create()
      .insertData('null', null)
      .insertData('undefined', undefined);
    const keys = ['missing', Symbol('missing'), 'null', 'undefined'] as const;

    for (const key of keys) {
      const result = builder.getData(key);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.value).toBeInstanceOf(EntityBuildError);
      }
    }
  });

  it('returns err without aborting when entity creation fails', () => {
    const cause = new Error('create failed');
    const createSpy = rs.spyOn(ecs, 'createEntity').mockImplementation(() => {
      throw cause;
    });
    const abortSpy = rs.spyOn(ecs, 'abort').mockImplementation(() => {});
    const errorSpy = rs.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const result = ecs.create().build();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.value).toBeInstanceOf(EntityBuildError);
        expect(result.value.cause).toBe(cause);
      }
      expect(abortSpy).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith('ENTITY BUILDER ERROR:', {
        cause,
      });
    } finally {
      createSpy.mockRestore();
      abortSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it('returns err without aborting a stale entity when creation fails', () => {
    const cause = new Error('create failed');
    const existingEntity = ecs.createEntity();
    const builder = ecs.create();
    builder.entity = existingEntity;
    const createSpy = rs.spyOn(ecs, 'createEntity').mockImplementation(() => {
      throw cause;
    });
    const abortSpy = rs.spyOn(ecs, 'abort').mockImplementation(() => {});
    const errorSpy = rs.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const result = builder.build();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.value).toBeInstanceOf(EntityBuildError);
        expect(result.value.cause).toBe(cause);
      }
      expect(abortSpy).not.toHaveBeenCalled();
      expect(ecs.entityManager.entities.has(existingEntity.id)).toBe(true);
    } finally {
      createSpy.mockRestore();
      abortSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it('returns err and aborts when component addition throws', () => {
    const cause = new Error('add failed');
    const addSpy = rs.spyOn(ecs, 'addComponent').mockImplementation(() => {
      throw cause;
    });
    const abort = ecs.abort.bind(ecs);
    const abortSpy = rs.spyOn(ecs, 'abort').mockImplementation(abort);
    const errorSpy = rs.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const builder = ecs.create().add(new Foo());
      const result = builder.build();
      const entity = builder.entity;

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.value).toBeInstanceOf(EntityBuildError);
        expect(result.value.cause).toBe(cause);
      }
      expect(abortSpy).toHaveBeenCalledWith(entity);
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(ecs.creating.has(entity.id)).toBe(false);
      expect(ecs.entityManager.entities.has(entity.id)).toBe(false);
    } finally {
      addSpy.mockRestore();
      abortSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it('returns err and aborts when any builder callback throws', () => {
    const cause = new Error('callback failed');
    const cases: Array<[string, (builder: EntityBuilder) => EntityBuilder]> = [
      [
        'init',
        (builder) =>
          builder.init(() => {
            throw cause;
          }),
      ],
      [
        'component',
        (builder) =>
          builder.addWith(() => {
            throw cause;
          }),
      ],
      [
        'also',
        (builder) =>
          builder.also(() => {
            throw cause;
          }),
      ],
      [
        'tag',
        (builder) =>
          builder.tagWith(() => {
            throw cause;
          }),
      ],
      [
        'group',
        (builder) =>
          builder.groupWith(() => {
            throw cause;
          }),
      ],
    ];

    for (const [_name, configure] of cases) {
      const abort = ecs.abort.bind(ecs);
      const abortSpy = rs.spyOn(ecs, 'abort').mockImplementation(abort);
      const errorSpy = rs.spyOn(console, 'error').mockImplementation(() => {});

      try {
        const builder = configure(ecs.create());
        const result = builder.build();
        const entity = builder.entity;

        expect(isErr(result)).toBe(true);
        if (isErr(result)) {
          expect(result.value).toBeInstanceOf(EntityBuildError);
          expect(result.value.cause).toBe(cause);
        }
        expect(abortSpy).toHaveBeenCalledTimes(1);
        expect(abortSpy).toHaveBeenCalledWith(entity);
        expect(errorSpy).toHaveBeenCalledTimes(1);
        expect(ecs.creating.has(entity.id)).toBe(false);
        expect(ecs.entityManager.entities.has(entity.id)).toBe(false);
      } finally {
        abortSpy.mockRestore();
        errorSpy.mockRestore();
      }
    }
  });
});
