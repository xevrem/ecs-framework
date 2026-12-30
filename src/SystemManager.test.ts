import { describe, expect, it, rs } from '@rstest/core';
import { none, some } from 'onsreo';
import { Bag } from './Bag';
import { Component } from './Component';
import { EcsInstance } from './EcsInstance';
import ecsRig from './EcsRig';
import { SystemManager } from './SystemManager';
import type { SmartResolve, SmartUpdate } from './types';

describe('SystemManager', () => {
  it('should instantiate without crashing', () => {
    const manager = new SystemManager(new EcsInstance());
    expect(manager).toBeDefined();
  });

  it('should be able to register systems', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({
          needed: [],
        }),
        {},
      );
      expect(system).toEqual(system);
      expect(rig.ecs.systemManager.systems.includes(system)).toBeTruthy();
    });
  });

  it('should include late registrations in static then reactive order', () => {
    ecsRig((rig) => {
      const manager = rig.ecs.systemManager;
      const reactive = manager.registerSystem(
        rig.makeSystemType({ needed: [] }),
        {
          reactive: true,
        },
      );
      expect(manager.systems).toEqual([reactive]);
      const added = manager.registerSystem(
        rig.makeSystemType({ needed: [] }),
        {},
      );
      expect(manager.systems).toEqual([added, reactive]);
    });
  });

  it('should update an entity before the first systems access', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const system = rig.ecs.registerSystem(
        rig.makeSystemType({ needed: [Foo] }),
        {},
      );
      const update = rs.spyOn(system, 'update');
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, new Foo());
      rig.ecs.systemManager.updateEntity(entity);
      expect(update).toHaveBeenCalledWith(entity);
    });
  });

  it('should initializeSystems', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({ needed: [] }),
        {},
      );
      const spy = rs.spyOn(system, 'initialize');
      rig.ecs.systemManager.initializeSystems();
      expect(spy).toHaveBeenCalled();
    });
  });

  it('should systemsLoadContent', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({ needed: [] }),
        {},
      );
      const spy = rs.spyOn(system, 'load');
      rig.ecs.systemManager.loadSystems();
      expect(spy).toHaveBeenCalled();
    });
  });

  it('should resolve entities for static systems', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const system = rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({ needed: [Foo] }),
        {},
      );
      const entity = rig.ecs.createEntity();
      const comp = new Foo();
      rig.ecs.addComponent(entity, comp);
      expect(system.entities.count).toEqual(0);
      rig.ecs.systemManager.createEntity(entity);
      expect(system.entities.count).toEqual(1);
      rig.ecs.removeComponent(comp);
      const resolving = new Bag<SmartResolve>();
      resolving.set(entity.id, [entity, []]);
      rig.ecs.systemManager.resolveEntities(resolving);
      expect(system.entities.count).toEqual(0);
    });
  });

  it("should not resolve entities for components it doesn't want", () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const OtherComp = rig.makeComponentType();
      const system = rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({
          needed: [Foo],
          unwanted: [OtherComp],
        }),
        {},
      );
      const entity = rig.ecs.createEntity();
      const comp = new Foo();
      rig.ecs.addComponent(entity, comp);
      expect(system.entities.count).toEqual(0);
      rig.ecs.systemManager.createEntity(entity);
      expect(system.entities.count).toEqual(1);
      const other = new OtherComp();
      rig.ecs.addComponent(entity, other);
      const resolving = new Bag<SmartResolve>();
      resolving.set(entity.id, [entity, []]);
      rig.ecs.systemManager.resolveEntities(resolving);
      expect(system.entities.count).toEqual(0);
    });
  });

  it('should resolve entities for reactive systems', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const Sys = rig.makeSystemType({
        needed: [Foo],
      });
      const system = rig.ecs.registerSystem(Sys, {
        reactive: true,
      });
      const entity = rig.ecs.createEntity();
      const comp = new Foo();
      rig.ecs.addComponent(entity, comp);
      expect(system.entities.count).toEqual(0);
      rig.ecs.resolveEntities();
      expect(system.entities.count).toEqual(1);
      rig.ecs.scheduleSystems();
      rig.ecs.runSystems();
      expect(system.entities.count).toEqual(0);
      rig.ecs.update(comp);
      rig.ecs.resolveEntities();
      expect(system.entities.count).toEqual(1);
    });
  });

  it('should delete an entity', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const system = rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({
          needed: [Foo],
        }),
        {},
      );
      const entity = rig.ecs.createEntity();
      const comp = new Foo();
      rig.ecs.addComponent(entity, comp);
      expect(system.entities.count).toEqual(0);
      const resolving = new Bag<SmartResolve>();
      resolving.set(entity.id, [entity, []]);
      rig.ecs.systemManager.resolveEntities(resolving);
      expect(system.entities.count).toEqual(1);
      rig.ecs.systemManager.deleteEntity(entity);
      expect(system.entities.count).toEqual(0);
    });
  });

  it('should return some or none from getSystemByTypeName', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({ needed: [] }),
        {},
      );
      expect(
        rig.ecs.systemManager.getSystemByTypeName(system.constructor.name),
      ).toEqual(some(system));
      expect(rig.ecs.systemManager.getSystemByTypeName('Missing')).toEqual(
        none(),
      );
    });
  });

  it('should register component types when registering a system', () => {
    ecsRig((rig) => {
      class Baz extends Component {}
      expect(Baz.type).toEqual(-1);
      rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({ needed: [Baz] }),
        {},
      );
      expect(Baz.type).toBeGreaterThanOrEqual(0);
    });
  });

  it('should skip empty slots when resolving entities', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const system = rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({ needed: [Foo] }),
        {},
      );
      let entity = rig.ecs.createEntity();
      while (entity.id < 2) entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, new Foo());
      const resolving = new Bag<SmartResolve>();
      resolving.set(0, none() as never);
      resolving.set(entity.id, [entity, []]);
      expect(() =>
        rig.ecs.systemManager.resolveEntities(resolving),
      ).not.toThrow();
      expect(system.entities.count).toEqual(1);
    });
  });

  it('should skip empty slots when updating', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({ needed: [Foo] }),
        {},
      );
      let received: unknown[] = [];
      rig.ecs.withUpdateSystem([[Foo]], ({ query }) => {
        received = [...query.entities];
      });
      let entity = rig.ecs.createEntity();
      while (entity.id < 2) entity = rig.ecs.createEntity();
      const comp = new Foo();
      rig.ecs.addComponent(entity, comp);
      const inner = new Bag<SmartUpdate>();
      inner.set(0, none() as never);
      inner.set(1, [comp, []]);
      const updated = new Bag<Bag<SmartUpdate>>();
      updated.set(0, none() as never);
      updated.set(entity.id, inner);
      expect(() => rig.ecs.systemManager.update(updated)).not.toThrow();
      rig.ecs.systemManager.runQuerySystems(0);
      expect(received).toEqual([entity]);
    });
  });

  it('should stop all functional systems after cleanup', () => {
    const ecs = new EcsInstance();
    const run = rs.fn();
    ecs.withSystem([[]], run);
    ecs.withAddSystem([[]], run);
    ecs.withCreateSystem([[]], run);
    ecs.withDeleteSystem([[]], run);
    ecs.withUpdateSystem([[]], run);

    ecs.systemManager.runQuerySystems(0);
    ecs.systemManager.deleteEntity(ecs.createEntity());
    expect(run).toHaveBeenCalledTimes(5);

    ecs.cleanUp();
    run.mockClear();
    ecs.systemManager.runQuerySystems(0);
    ecs.systemManager.deleteEntity(ecs.createEntity());
    expect(run).not.toHaveBeenCalled();
  });

  it('should cleanUp', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.systemManager.registerSystem(
        rig.makeSystemType({
          needed: [Foo],
        }),
        {},
      );
      expect(rig.ecs.systemManager.systems.length).toEqual(1);
      rig.ecs.systemManager.cleanUp();
      expect(rig.ecs.systemManager.systems.length).toEqual(0);
    });
  });
});
