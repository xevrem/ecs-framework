import { beforeEach, describe, expect, it } from '@rstest/core';
import { isNone, isSome, type Optional } from 'onsreo';
import { Component } from './Component';
import { ComponentMapper } from './ComponentMapper';
import { EcsInstance } from './EcsInstance';
import { Entity } from './Entity';

type Read = (
  component: typeof Component,
  entity: Entity,
  ecs: EcsInstance,
) => Optional<Component>;

const reads: [string, Read][] = [
  [
    'get',
    (component, entity, ecs) => new ComponentMapper(component, ecs).get(entity),
  ],
  [
    'getById',
    (component, entity, ecs) =>
      new ComponentMapper(component, ecs).getById(entity.id),
  ],
  [
    'static get',
    (component, entity, ecs) => ComponentMapper.get(component, entity, ecs),
  ],
];

describe('ComponentMapper', () => {
  let ecs: EcsInstance;
  class Foo extends Component {
    data!: number;
  }

  beforeEach(() => {
    ecs = new EcsInstance();
    ecs.componentManager.registerComponent(Foo);
  });

  it('should be intantiable', () => {
    new ComponentMapper(Foo, ecs);
  });

  for (const [name, read] of reads) {
    describe(name, () => {
      it('should return some component when the entity has it', () => {
        const entity = ecs.createEntity();
        const foo = new Foo();
        ecs.addComponent(entity, foo);

        const found = read(Foo, entity, ecs);

        expect(isSome(found)).toBe(true);
        if (isSome(found)) expect(found.value).toBe(foo);
      });

      it('should return none when the component was never added', () => {
        expect(isNone(read(Foo, ecs.createEntity(), ecs))).toBe(true);
        expect(isNone(read(Foo, new Entity(), ecs))).toBe(true);
      });

      it('should return none when the component was removed', () => {
        const entity = ecs.createEntity();
        const foo = new Foo();
        ecs.addComponent(entity, foo);
        ecs.componentManager.removeComponent(foo);

        expect(isNone(read(Foo, entity, ecs))).toBe(true);
      });

      it('should return none for an unregistered component type', () => {
        class Bar extends Component {}

        expect(isNone(read(Bar, ecs.createEntity(), ecs))).toBe(true);
      });

      it('should return none when the type id belongs to another class', () => {
        class First extends Component {}
        class Second extends Component {}
        const firstEcs = new EcsInstance();
        firstEcs.componentManager.registerComponent(First);
        const secondEcs = new EcsInstance();
        secondEcs.componentManager.registerComponent(Second);
        expect(First.type).toBe(Second.type);
        const entity = secondEcs.createEntity();
        secondEcs.addComponent(entity, new Second());

        expect(isNone(read(First, entity, secondEcs))).toBe(true);
      });
    });
  }

  it('should return some proxied component added with auto update', () => {
    const cm = new ComponentMapper(Foo, ecs);
    const entity = ecs.createEntity();
    ecs.addComponent(entity, new Foo(), true);

    const found = cm.get(entity);

    expect(isSome(found)).toBe(true);
    if (isSome(found)) expect(found.value).toBeInstanceOf(Foo);
  });

  describe('constructed before the class is registered', () => {
    const setup = () => {
      class Late extends Component {}
      const cm = new ComponentMapper(Late, ecs);
      ecs.componentManager.registerComponent(Late);
      const entity = ecs.createEntity();
      ecs.addComponent(entity, new Late());
      return { cm, entity };
    };

    it('should return none from get', () => {
      const { cm, entity } = setup();

      expect(isNone(cm.get(entity))).toBe(true);
    });

    it('should return none from getById', () => {
      const { cm, entity } = setup();

      expect(isNone(cm.getById(entity.id))).toBe(true);
    });
  });
});
