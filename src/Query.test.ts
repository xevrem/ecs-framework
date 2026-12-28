import { describe, expect, it } from '@rstest/core';
import { isNone, none, some } from 'onsreo';
import { Bag } from './Bag';
import { Component } from './Component';
import ecsRig from './EcsRig';
import type { Entity } from './Entity';
import { Query } from './Query';

describe('Query', () => {
  it('should instantiate without crashing', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      expect(
        () =>
          new Query({
            ecsInstance: rig.ecs,
            needed: [Foo],
          }),
      ).not.toThrow();
    });
  });

  it('should be able to test validity by id', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      rig.ecs.addComponent(entity, foo);
      const query = new Query({
        ecsInstance: rig.ecs,
        needed: [Foo],
      });
      expect(query.isValidById(entity.id)).toBeTruthy();
    });
  });

  it('should be able to test invalidity by id', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      const bar = new Bar();
      rig.ecs.addComponent(entity, foo);
      rig.ecs.addComponent(entity, bar);
      const query = new Query({
        ecsInstance: rig.ecs,
        needed: [Foo],
        unwanted: [Bar],
      });
      expect(query.isInvalidById(entity.id)).toBeTruthy();
    });
  });

  it('should be able to validateById', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      rig.ecs.addComponent(entity, foo);
      const query = new Query({
        ecsInstance: rig.ecs,
        needed: [Foo],
        unwanted: [Bar],
      });
      expect(query.validateById(entity.id)).toBeTruthy();
      const bar = new Bar();
      rig.ecs.addComponent(entity, bar);
      expect(query.validateById(entity.id)).toBeFalsy();
    });
  });

  it('should be able to get components', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      const bar = new Bar();
      rig.ecs.addComponent(entity, foo);
      rig.ecs.addComponent(entity, bar);
      const query = new Query({
        ecsInstance: rig.ecs,
        needed: [Foo],
      });
      query.entity = entity;
      expect(query.get(Foo)).toEqual(some(foo));
    });
  });

  it('should get none for a component that was never added', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const query = new Query({ ecsInstance: rig.ecs, needed: [Foo] });
      query.entity = rig.ecs.createEntity();
      expect(isNone(query.get(Foo))).toBe(true);
    });
  });

  it('should get none for a component that was removed', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      rig.ecs.addComponent(entity, foo);
      rig.ecs.componentManager.removeComponent(foo);
      const query = new Query({ ecsInstance: rig.ecs, needed: [Foo] });
      query.entity = entity;
      expect(isNone(query.get(Foo))).toBe(true);
    });
  });

  it('should get none for a component type that is not registered', () => {
    ecsRig((rig) => {
      class Unregistered extends Component {}
      const Foo = rig.makeComponentType();
      const query = new Query({ ecsInstance: rig.ecs, needed: [Foo] });
      query.entity = rig.ecs.createEntity();
      expect(isNone(query.get(Unregistered))).toBe(true);
    });
  });

  describe('resolve', () => {
    it('should give needed components and the entity without wrappers', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const Bar = rig.makeComponentType();
        const entity = rig.ecs.createEntity();
        const foo = new Foo(1);
        const bar = new Bar(2);
        rig.ecs.addComponent(entity, foo);
        rig.ecs.addComponent(entity, bar);
        const entities = new Bag<Entity>();
        entities.set(entity.id, entity);
        const query = new Query({ ecsInstance: rig.ecs, needed: [Foo, Bar] });
        query.resolve(entities);
        expect(query.data).toHaveLength(1);
        const [components, owner] = query.data[0];
        expect(components).toHaveLength(2);
        expect(components[0]).toBe(foo);
        expect(components[1]).toBe(bar);
        expect(owner).toBe(entity);
      });
    });

    it('should leave out an entity without each needed component', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const Bar = rig.makeComponentType();
        const complete = rig.ecs.createEntity();
        const partial = rig.ecs.createEntity();
        rig.ecs.addComponent(complete, new Foo());
        rig.ecs.addComponent(complete, new Bar());
        rig.ecs.addComponent(partial, new Foo());
        const entities = new Bag<Entity>();
        entities.set(complete.id, complete);
        entities.set(partial.id, partial);
        const query = new Query({ ecsInstance: rig.ecs, needed: [Foo, Bar] });
        query.resolve(entities);
        expect(query.data.map(([, entity]) => entity)).toEqual([complete]);
      });
    });

    it('should give optional components as some or none', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const Bar = rig.makeComponentType();
        const withBar = rig.ecs.createEntity();
        const withoutBar = rig.ecs.createEntity();
        const bar = new Bar(2);
        rig.ecs.addComponent(withBar, new Foo());
        rig.ecs.addComponent(withBar, bar);
        rig.ecs.addComponent(withoutBar, new Foo());
        const entities = new Bag<Entity>();
        entities.set(withBar.id, withBar);
        entities.set(withoutBar.id, withoutBar);
        const query = new Query({
          ecsInstance: rig.ecs,
          needed: [Foo],
          optional: [Bar],
        });
        query.resolve(entities);
        const optionals = new Map(
          query.data.map(([[, maybeBar], entity]) => [entity, maybeBar]),
        );
        expect(optionals.size).toBe(2);
        expect(optionals.get(withBar)).toEqual(some(bar));
        expect(optionals.get(withoutBar)).toEqual(none());
      });
    });

    it('should skip empty entity slots', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const entity = rig.ecs.createEntity();
        rig.ecs.addComponent(entity, new Foo());
        const entities = new Bag<Entity>();
        entities.set(1, entity);
        entities.set(1, undefined);
        entities.set(3, entity);
        const query = new Query({ ecsInstance: rig.ecs, needed: [Foo] });
        query.resolve(entities);
        expect(query.data.map(([, owner]) => owner)).toEqual([entity]);
      });
    });

    it('should leave out entities when a needed type is not registered', () => {
      ecsRig((rig) => {
        class Unregistered extends Component {}
        const entity = rig.ecs.createEntity();
        const entities = new Bag<Entity>();
        entities.set(entity.id, entity);
        const query = new Query({
          ecsInstance: rig.ecs,
          needed: [Unregistered],
        });
        query.resolve(entities);
        expect(query.data).toEqual([]);
      });
    });

    it('should give none when an optional type is not registered', () => {
      ecsRig((rig) => {
        class Unregistered extends Component {}
        const Foo = rig.makeComponentType();
        const entity = rig.ecs.createEntity();
        const foo = new Foo();
        rig.ecs.addComponent(entity, foo);
        const entities = new Bag<Entity>();
        entities.set(entity.id, entity);
        const query = new Query({
          ecsInstance: rig.ecs,
          needed: [Foo],
          optional: [Unregistered],
        });
        query.resolve(entities);
        expect(query.data).toEqual([[[foo, none()], entity]]);
      });
    });

    it('should clear earlier results for an empty bag', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const entity = rig.ecs.createEntity();
        rig.ecs.addComponent(entity, new Foo());
        const entities = new Bag<Entity>();
        entities.set(entity.id, entity);
        const query = new Query({ ecsInstance: rig.ecs, needed: [Foo] });
        query.resolve(entities);
        expect(query.data).toHaveLength(1);
        query.resolve(new Bag<Entity>());
        expect(query.data).toEqual([]);
      });
    });

    it('should leave out an entity with an unwanted component', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const Bar = rig.makeComponentType();
        const clean = rig.ecs.createEntity();
        const unwanted = rig.ecs.createEntity();
        rig.ecs.addComponent(clean, new Foo());
        rig.ecs.addComponent(unwanted, new Foo());
        rig.ecs.addComponent(unwanted, new Bar());
        const entities = new Bag<Entity>();
        entities.set(clean.id, clean);
        entities.set(unwanted.id, unwanted);
        const query = new Query({
          ecsInstance: rig.ecs,
          needed: [Foo],
          unwanted: [Bar],
        });
        query.resolve(entities);
        expect(query.data.map(([, entity]) => entity)).toEqual([clean]);
      });
    });
  });

  describe('isOptional', () => {
    it('should return true when the entity has an optional component', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const Bar = rig.makeComponentType();
        const entity = rig.ecs.createEntity();
        rig.ecs.addComponent(entity, new Foo());
        rig.ecs.addComponent(entity, new Bar());
        const query = new Query({
          ecsInstance: rig.ecs,
          needed: [Foo],
          optional: [Bar],
        });
        expect(query.isOptional(entity)).toBe(true);
      });
    });

    it('should return false when the entity lacks the optional component', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const Bar = rig.makeComponentType();
        const entity = rig.ecs.createEntity();
        rig.ecs.addComponent(entity, new Foo());
        const query = new Query({
          ecsInstance: rig.ecs,
          needed: [Foo],
          optional: [Bar],
        });
        expect(query.isOptional(entity)).toBe(false);
      });
    });

    it('should skip null or undefined optional elements without throwing', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const entity = rig.ecs.createEntity();
        rig.ecs.addComponent(entity, new Foo());
        const query = new Query({
          ecsInstance: rig.ecs,
          needed: [Foo],
          optional: [null as unknown as typeof Foo],
        });
        expect(query.isOptional(entity)).toBe(false);
        expect(query.isOptionalById(entity.id)).toBe(false);
      });
    });
  });

  describe('isOptionalById', () => {
    it('should return true when the entity has an optional component', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const Bar = rig.makeComponentType();
        const entity = rig.ecs.createEntity();
        rig.ecs.addComponent(entity, new Foo());
        rig.ecs.addComponent(entity, new Bar());
        const query = new Query({
          ecsInstance: rig.ecs,
          needed: [Foo],
          optional: [Bar],
        });
        expect(query.isOptionalById(entity.id)).toBe(true);
      });
    });

    it('should return false when the entity lacks the optional component', () => {
      ecsRig((rig) => {
        const Foo = rig.makeComponentType();
        const Bar = rig.makeComponentType();
        const entity = rig.ecs.createEntity();
        rig.ecs.addComponent(entity, new Foo());
        const query = new Query({
          ecsInstance: rig.ecs,
          needed: [Foo],
          optional: [Bar],
        });
        expect(query.isOptionalById(entity.id)).toBe(false);
      });
    });
  });
});
