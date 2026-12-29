import { describe, expect, it } from '@rstest/core';
import { isErr, isNone, isOk, isSome } from 'onsreo';
import { Component } from './Component';
import { EcsInstance } from './EcsInstance';
import ecsRig from './EcsRig';

describe('EcsInstance', () => {
  it('should create an ECS instance without crashing', () => {
    expect(() => new EcsInstance()).not.toThrow();
  });

  it('should check for components by entity ID', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      const entity = rig.ecs.createEntity();
      expect(rig.ecs.hasComponentByIdOfTypeId(entity.id, foo.type)).toBeFalsy();
      rig.ecs.addComponent(entity, foo);
      expect(
        rig.ecs.hasComponentByIdOfTypeId(entity.id, foo.type),
      ).toBeTruthy();
    });
  });

  it('should check for components by tag', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, foo);
      expect(rig.ecs.hasComponentByTagOfTypeId('tag', foo.type)).toBeFalsy();
      rig.ecs.tagManager.tagEntity('tag', entity);
      expect(rig.ecs.hasComponentByTagOfTypeId('tag', foo.type)).toBeTruthy();
    });
  });

  it('should be able to delete an entity', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      const before = rig.ecs.getEntity(entity.id);
      expect(isSome(before)).toBe(true);
      if (isSome(before)) expect(before.value).toEqual(entity);
      rig.ecs.deleteEntity(entity);
      rig.ecs.resolveEntities();
      expect(isNone(rig.ecs.getEntity(entity.id))).toBe(true);
    });
  });

  it('should be able to resolve all entities', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, foo);
      const system = rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({ needed: [Foo] }),
        {},
      );
      rig.ecs.resolveEntities();
      expect(system.entities.contains(entity)).toBeTruthy();
    });
  });

  it('should be able to update time', () => {
    ecsRig((rig) => {
      const time = performance.now();
      rig.ecs.updateTime(time);
      expect(rig.ecs.delta).not.toEqual(0);
      expect(rig.ecs.elapsed).not.toEqual(0);
      expect(rig.ecs.lastTime).toEqual(time);
    });
  });

  it('should be able to update time by delta', () => {
    ecsRig((rig) => {
      const time = performance.now();
      rig.ecs.updateByDelta(time);
      expect(rig.ecs.delta).toEqual(time);
      expect(rig.ecs.elapsed).not.toEqual(0);
      expect(rig.ecs.lastTime).not.toEqual(0);
    });
  });

  it('should be able to iterate over entity queries with joinAll', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const Baz = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Baz);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      const e3 = rig.ecs.createEntity();

      const foo1 = new Foo();
      const foo2 = new Foo();
      const foo3 = new Foo();
      const bar2 = new Bar();
      const baz3 = new Baz();
      rig.ecs.addComponent(e1, foo1);
      rig.ecs.addComponent(e2, foo2);
      rig.ecs.addComponent(e3, foo3);
      rig.ecs.addComponent(e2, bar2);
      rig.ecs.addComponent(e3, baz3);
      rig.ecs.resolveEntities();
      let neededCount = 0,
        optionalCount = 0;
      for (const [[foo, bar], entity] of rig.ecs.joinAll([Foo], [Bar], [Baz])) {
        if (entity === e1) expect(foo).toBe(foo1);
        if (entity === e2) {
          expect(foo).toBe(foo2);
          expect(isSome(bar)).toBe(true);
          if (isSome(bar)) expect(bar.value).toBe(bar2);
        }
        if (entity === e3) {
          expect(foo).toBe(foo3);
          expect(isNone(bar)).toBe(true);
        }
        if (foo) neededCount++;
        if (isSome(bar)) optionalCount++;
      }
      expect(neededCount).toEqual(2);
      expect(optionalCount).toEqual(1);
    });
  });

  it('should be able to iterate over entity queries with join', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const Baz = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Baz);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      const e3 = rig.ecs.createEntity();

      const foo1 = new Foo();
      const foo2 = new Foo();
      const foo3 = new Foo();
      const bar2 = new Bar();
      const baz3 = new Baz();
      rig.ecs.addComponent(e1, foo1);
      rig.ecs.addComponent(e2, foo2);
      rig.ecs.addComponent(e3, foo3);
      rig.ecs.addComponent(e2, bar2);
      rig.ecs.addComponent(e3, baz3);
      rig.ecs.resolveEntities();
      let neededCount = 0,
        optionalCount = 0;
      for (const [[foo, bar], entity] of rig.ecs.join(
        [e1, e2, e3],
        [Foo],
        [Bar],
        [Baz],
      )) {
        if (entity === e1) expect(foo).toBe(foo1);
        if (entity === e2) {
          expect(foo).toBe(foo2);
          expect(isSome(bar)).toBe(true);
          if (isSome(bar)) expect(bar.value).toBe(bar2);
        }
        if (entity === e3) {
          expect(foo).toBe(foo3);
          expect(isNone(bar)).toBe(true);
        }
        if (foo) neededCount++;
        if (isSome(bar)) optionalCount++;
      }
      expect(neededCount).toEqual(2);
      expect(optionalCount).toEqual(1);
    });
  });

  it('should be able to retrieve components for entities', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const Baz = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Baz);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();

      const foo1 = new Foo();
      const foo2 = new Foo();
      const bar2 = new Bar();
      rig.ecs.addComponent(e1, foo1);
      rig.ecs.addComponent(e2, foo2);
      rig.ecs.addComponent(e2, bar2);
      rig.ecs.resolveEntities();

      const result1 = rig.ecs.retrieve(e1, [Foo], [Bar]);
      expect(isOk(result1)).toBe(true);
      if (isOk(result1)) {
        const [foo, bar] = result1.value;
        expect(foo).toBe(foo1);
        expect(isNone(bar)).toBe(true);
      }

      const result2 = rig.ecs.retrieve(e2, [Foo, Bar]);
      expect(isOk(result2)).toBe(true);
      if (isOk(result2)) {
        const [foo, bar] = result2.value;
        expect(foo).toBe(foo2);
        expect(bar).toBe(bar2);
      }
    });
  });

  it('should be able to retrieveById components for entities', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const Baz = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Baz);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();

      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.addComponent(e2, new Bar());
      rig.ecs.resolveEntities();

      const result1 = rig.ecs.retrieveById(e1.id, [Foo], [Bar]);
      expect(isOk(result1)).toBe(true);
      if (isOk(result1)) {
        const [foo, bar] = result1.value;
        expect(foo).toBeDefined();
        expect(isNone(bar)).toBe(true);
      }

      const result2 = rig.ecs.retrieveById(e2.id, [Foo, Bar]);
      expect(isOk(result2)).toBe(true);
      if (isOk(result2)) {
        const [foo, bar] = result2.value;
        expect(foo).toBeDefined();
        expect(bar).toBeDefined();
      }
    });
  });

  it('should do nothing when updateComponent targets a missing component', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const entity = rig.ecs.createEntity();
      expect(() => rig.ecs.updateComponent(entity, Foo)).not.toThrow();
      rig.ecs.resolveEntities();
      expect(rig.ecs.updating.count).toEqual(0);
    });
  });

  it('should give functional systems an Entity, not a wrapper', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const created: unknown[] = [];
      const added: unknown[] = [];
      const deleted: unknown[] = [];
      rig.ecs.withCreateSystem([[Foo]], ({ query }) => {
        created.push(...query.entities);
      });
      rig.ecs.withAddSystem([[Foo]], ({ query }) => {
        added.push(...query.entities);
      });
      rig.ecs.withDeleteSystem([[Foo]], ({ query }) => {
        deleted.push(...query.entities);
      });
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, new Foo());
      rig.ecs.resolveEntities();
      rig.ecs.scheduleSystems();
      rig.ecs.runSystems();
      expect(created).toEqual([entity]);
      rig.ecs.resolve(entity);
      rig.ecs.resolveEntities();
      rig.ecs.runSystems();
      expect(added).toEqual([entity]);
      rig.ecs.deleteEntity(entity);
      rig.ecs.resolveEntities();
      expect(deleted).toEqual([entity]);
    });
  });

  it('should iterate over entities with joinByBag', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      const foo1 = new Foo();
      const foo2 = new Foo();
      rig.ecs.addComponent(e1, foo1);
      rig.ecs.addComponent(e2, foo2);
      rig.ecs.resolveEntities();

      const bag = rig.ecs.entityManager.entities;
      const results = [...rig.ecs.joinByBag(bag, [Foo])];
      expect(results.length).toEqual(2);
      for (const [[foo], entity] of results) {
        if (entity === e1) expect(foo).toBe(foo1);
        if (entity === e2) expect(foo).toBe(foo2);
      }
    });
  });

  it('should skip empty entity slots in joinByBag', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.resolveEntities();
      rig.ecs.deleteEntity(e1);
      rig.ecs.resolveEntities();

      const bag = rig.ecs.entityManager.entities;
      const results = [...rig.ecs.joinByBag(bag, [Foo])];
      expect(results.length).toEqual(1);
    });
  });

  it('should iterate over entities with joinByComponentBag', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.resolveEntities();

      const fooBag = rig.ecs.componentManager.components.get(Foo.type);
      expect(isSome(fooBag)).toBe(true);
      if (isSome(fooBag)) {
        const results = [...rig.ecs.joinByComponentBag(fooBag.value, [Foo])];
        expect(results.length).toEqual(2);
      }
    });
  });

  it('should skip absent component owners in joinByComponentBag', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const foo1 = new Foo();
      rig.ecs.addComponent(e1, foo1);
      rig.ecs.resolveEntities();
      rig.ecs.deleteEntity(e1);
      rig.ecs.resolveEntities();

      const fooBag = rig.ecs.componentManager.components.get(Foo.type);
      expect(isSome(fooBag)).toBe(true);
      if (isSome(fooBag)) {
        const results = [...rig.ecs.joinByComponentBag(fooBag.value, [Foo])];
        expect(results.length).toEqual(0);
      }
    });
  });

  it('should iterate over entities with joinByGroup', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.groupManager.addEntityToGroup('group1', e1);
      rig.ecs.groupManager.addEntityToGroup('group1', e2);
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.joinByGroup('group1', [Foo])];
      expect(results.length).toEqual(2);
    });
  });

  it('should yield nothing from joinByGroup for a missing group', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const results = [...rig.ecs.joinByGroup('nonexistent', [Foo])];
      expect(results.length).toEqual(0);
    });
  });

  it('should iterate over entities with joinById', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.joinById([e1.id, e2.id], [Foo])];
      expect(results.length).toEqual(2);
    });
  });

  it('should skip absent ids in joinById', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.joinById([e1.id, 9999], [Foo])];
      expect(results.length).toEqual(1);
    });
  });

  it('should iterate over entities with joinByTag', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.tagManager.tagEntity('tag1', e1);
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.joinByTag(['tag1'], [Foo])];
      expect(results.length).toEqual(1);
    });
  });

  it('should skip absent tags in joinByTag', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.tagManager.tagEntity('tag1', e1);
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.joinByTag(['tag1', 'nonexistent'], [Foo])];
      expect(results.length).toEqual(1);
    });
  });

  it('should iterate over entities with joinBySet', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.resolveEntities();

      const set = new Set([e1, e2]);
      const results = [...rig.ecs.joinBySet(set, [Foo])];
      expect(results.length).toEqual(2);
    });
  });

  it('should iterate over entities with joinByComponentSet', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      const foo1 = new Foo();
      const foo2 = new Foo();
      rig.ecs.addComponent(e1, foo1);
      rig.ecs.addComponent(e2, foo2);
      rig.ecs.resolveEntities();

      const set = new Set([foo1, foo2]);
      const results = [...rig.ecs.joinByComponentSet(set, [Foo])];
      expect(results.length).toEqual(2);
    });
  });

  it('should skip absent component owners in joinByComponentSet', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const foo1 = new Foo();
      rig.ecs.addComponent(e1, foo1);
      rig.ecs.resolveEntities();
      rig.ecs.deleteEntity(e1);
      rig.ecs.resolveEntities();

      const set = new Set([foo1]);
      const results = [...rig.ecs.joinByComponentSet(set, [Foo])];
      expect(results.length).toEqual(0);
    });
  });

  it('should retrieve components by tag with retrieveByTag', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.tagManager.tagEntity('tag1', e1);
      rig.ecs.resolveEntities();

      const result = rig.ecs.retrieveByTag('tag1', [Foo], [Bar]);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const [foo, bar] = result.value;
        expect(foo).toBeDefined();
        expect(isNone(bar)).toBe(true);
      }
    });
  });

  it('should return err from retrieveByTag for an absent tag', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const result = rig.ecs.retrieveByTag('nonexistent', [Foo]);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.value.message).toBe('TAG DOES NOT CORRESPOND TO ENTITY!');
      }
    });
  });

  it('should return err from retrieveById for an absent id', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const result = rig.ecs.retrieveById(9999, [Foo]);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.value.message).toBe('ID DOES NOT CORRESPOND TO ENTITY!');
      }
    });
  });

  it('should return err from retrieve when a needed component is missing', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.resolveEntities();

      const result = rig.ecs.retrieve(e1, [Foo, Bar]);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.value.message).toBe('RETRIEVE FAILED!');
      }
    });
  });

  it('should return err from retrieveById when a needed component is missing', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.resolveEntities();

      const result = rig.ecs.retrieveById(e1.id, [Foo, Bar]);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.value.message).toBe('RETRIEVE FAILED');
      }
    });
  });

  it('should return err from retrieveByTag when a needed component is missing', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.tagManager.tagEntity('tag1', e1);
      rig.ecs.resolveEntities();

      const result = rig.ecs.retrieveByTag('tag1', [Foo, Bar]);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.value.message).toBe('RETRIEVE FAILED');
      }
    });
  });

  it('should iterate over matching entities with query', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      const e3 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.addComponent(e2, new Bar());
      rig.ecs.addComponent(e3, new Bar());
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.query([Foo])];
      expect(results.length).toEqual(2);
      for (const [foo] of results) {
        expect(foo).toBeDefined();
      }
    });
  });

  it('should match no entities in query for an unregistered component type', () => {
    ecsRig((rig) => {
      class Unregistered extends Component {}
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.query([Unregistered])];
      expect(results.length).toEqual(0);
    });
  });

  it('should skip deleted entity slots in joinAll', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.resolveEntities();
      rig.ecs.deleteEntity(e1);
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.joinAll([Foo])];
      expect(results.length).toEqual(1);
    });
  });

  it('should skip deleted entity slots in query', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      const e2 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.resolveEntities();
      rig.ecs.deleteEntity(e1);
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.query([Foo])];
      expect(results.length).toEqual(1);
    });
  });

  it('should match no entities in joinAll for an unregistered needed component type', () => {
    ecsRig((rig) => {
      class Unregistered extends Component {}
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.resolveEntities();

      const results = [...rig.ecs.joinAll([Unregistered])];
      expect(results.length).toEqual(0);
    });
  });

  it('should check hasComponent with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, new Foo());
      expect(rig.ecs.hasComponent(entity, Foo)).toBe(true);
      expect(rig.ecs.hasComponent(entity, Bar)).toBe(false);
    });
  });

  it('should check hasComponentById with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, new Foo());
      expect(rig.ecs.hasComponentById(entity.id, Foo)).toBe(true);
      expect(rig.ecs.hasComponentById(entity.id, Bar)).toBe(false);
    });
  });

  it('should check hasComponentByTag with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, new Foo());
      rig.ecs.tagManager.tagEntity('tag1', entity);
      expect(rig.ecs.hasComponentByTag('tag1', Foo)).toBe(true);
      expect(rig.ecs.hasComponentByTag('tag1', Bar)).toBe(false);
    });
  });

  it('should getComponent with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      rig.ecs.addComponent(entity, foo);
      const result = rig.ecs.getComponent(entity, Foo);
      expect(isSome(result)).toBe(true);
      if (isSome(result)) expect(result.value).toBe(foo);
    });
  });

  it('should getComponentById with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      rig.ecs.addComponent(entity, foo);
      const result = rig.ecs.getComponentById(entity.id, Foo);
      expect(isSome(result)).toBe(true);
      if (isSome(result)) expect(result.value).toBe(foo);
      expect(isNone(rig.ecs.getComponentById(entity.id, Bar))).toBe(true);
    });
  });

  it('should getComponentsByType with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      rig.ecs.addComponent(entity, foo);
      const result = rig.ecs.getComponentsByType(Foo);
      expect(isSome(result)).toBe(true);
      if (isSome(result)) {
        const slot = result.value.get(entity.id);
        expect(isSome(slot)).toBe(true);
        if (isSome(slot)) expect(slot.value).toBe(foo);
      }
    });
  });

  it('should return none from getComponentsByType for an unregistered class', () => {
    ecsRig((rig) => {
      class Unregistered extends Component {}
      const result = rig.ecs.getComponentsByType(Unregistered);
      expect(isNone(result)).toBe(true);
    });
  });

  it('getComponentByTag returns some(component) when the tagged entity has the component', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      foo.data = 42;
      rig.ecs.addComponent(entity, foo);
      rig.ecs.tagManager.tagEntity('foo', entity);

      const result = rig.ecs.getComponentByTag('foo', Foo);
      expect(result).not.toBeUndefined();
      expect(isSome(result)).toBe(true);
      if (isSome(result)) {
        expect(result.value).toBe(foo);
        expect(result.value.data).toBe(42);
      }
    });
  });

  it('getComponentByTag returns none() when the tag has no entity', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();

      const result = rig.ecs.getComponentByTag('missing', Foo);
      expect(result).not.toBeUndefined();
      expect(isNone(result)).toBe(true);
    });
  });

  it('getComponentByTag returns none() when the entity does not have the component', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const Bar = rig.makeComponentType();
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, new Foo());
      rig.ecs.tagManager.tagEntity('foo', entity);

      const result = rig.ecs.getComponentByTag('foo', Bar);
      expect(result).not.toBeUndefined();
      expect(isNone(result)).toBe(true);
    });
  });

  describe('tagExists', () => {
    it('returns false for an unused tag and true after tagging an entity', () => {
      ecsRig((rig) => {
        expect(rig.ecs.tagExists('player')).toBe(false);
        const entity = rig.ecs.createEntity();
        rig.ecs.tagManager.tagEntity('player', entity);
        expect(rig.ecs.tagExists('player')).toBe(true);
      });
    });

    it('returns false after removeTag', () => {
      ecsRig((rig) => {
        const entity = rig.ecs.createEntity();
        rig.ecs.tagManager.tagEntity('player', entity);
        expect(rig.ecs.tagExists('player')).toBe(true);
        rig.ecs.tagManager.removeTag('player');
        expect(rig.ecs.tagExists('player')).toBe(false);
      });
    });

    it('returns false after the tagged entity is deleted', () => {
      ecsRig((rig) => {
        const entity = rig.ecs.createEntity();
        rig.ecs.tagManager.tagEntity('player', entity);
        expect(rig.ecs.tagExists('player')).toBe(true);
        rig.ecs.deleteEntity(entity);
        rig.ecs.resolveEntities();
        expect(rig.ecs.tagExists('player')).toBe(false);
      });
    });

    it('returns false after cleanUp', () => {
      ecsRig((rig) => {
        const entity = rig.ecs.createEntity();
        rig.ecs.tagManager.tagEntity('player', entity);
        expect(rig.ecs.tagExists('player')).toBe(true);
        rig.ecs.cleanUp();
        expect(rig.ecs.tagExists('player')).toBe(false);
      });
    });
  });
});
