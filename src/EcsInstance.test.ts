import { describe, expect, it } from '@rstest/core';
import { isNone, isSome } from 'onsreo';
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

      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.addComponent(e3, new Foo());
      rig.ecs.addComponent(e2, new Bar());
      rig.ecs.addComponent(e3, new Baz());
      rig.ecs.resolveEntities();
      let neededCount = 0,
        optionalCount = 0;
      for (const [[foo, bar]] of rig.ecs.joinAll([Foo], [Bar], [Baz])) {
        foo && neededCount++;
        bar && optionalCount++;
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

      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.addComponent(e3, new Foo());
      rig.ecs.addComponent(e2, new Bar());
      rig.ecs.addComponent(e3, new Baz());
      rig.ecs.resolveEntities();
      let neededCount = 0,
        optionalCount = 0;
      for (const [[foo, bar]] of rig.ecs.join(
        [e1, e2, e3],
        [Foo],
        [Bar],
        [Baz],
      )) {
        foo && neededCount++;
        bar && optionalCount++;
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

      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.addComponent(e2, new Bar());
      rig.ecs.resolveEntities();

      let [foo, bar] = rig.ecs.retrieve(e1, [Foo], [Bar]);
      expect(foo).toBeDefined();
      expect(bar).not.toBeDefined();
      [foo, bar] = rig.ecs.retrieve(e2, [Foo, Bar]);
      expect(foo).toBeDefined();
      expect(bar).toBeDefined();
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

      let [foo, bar] = rig.ecs.retrieveById(e1.id, [Foo], [Bar]);
      expect(foo).toBeDefined();
      expect(bar).not.toBeDefined();
      [foo, bar] = rig.ecs.retrieveById(e2.id, [Foo, Bar]);
      expect(foo).toBeDefined();
      expect(bar).toBeDefined();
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
});
