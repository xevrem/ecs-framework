/*eslint no-empty-function: off*/
import { beforeEach, describe, expect, it, rs } from '@rstest/core';
import type { Bag } from './Bag';
import { Component } from './Component';
import ecsRig from './EcsRig';
import type { Entity } from './Entity';
import { EntitySystem, type EntitySystemArgs } from './EntitySystem';
import type { Query } from './Query';

describe('EntitySystem', () => {
  class TestComp extends Component {
    foo!: number;
  }

  class TestSystem<T extends object = object> extends EntitySystem<T> {
    constructor(props: EntitySystemArgs<T>) {
      super({
        ...props,
        needed: [TestComp],
      });
    }
    initialize(): void {}
    load(_entities: Bag<Entity>): void {}
    created(_entity: Entity): void {}
    deleted(_entity: Entity): void {}
    removed(_entity: Entity): void {}
    added(_entity: Entity): void {}
    cleanUp(_entities: Bag<Entity>): void {}
    reset(): void {
      this.entities.clear();
    }
    begin(): void {}
    end(): void {}
    process(
      _entity: Entity,
      _query: Query<
        typeof this.needed,
        typeof this.optional,
        typeof this.unwanted
      >,
      _delta: number,
    ): void {}
  }

  beforeEach(() => {
    TestSystem.id = -1;
  });

  it('should instantiate without crashing', () => {
    ecsRig((rig) => {
      expect(() => rig.ecs.registerSystem(TestSystem, {})).not.toThrow();
    });
  });

  it('should handle initializing', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const spy = rs.spyOn(system, 'initialize');
      rig.ecs.systemManager.initializeSystems();
      expect(spy).toHaveBeenCalled();
    });
  });

  it('should handle id assignment and recall', () => {
    ecsRig((rig) => {
      expect(TestSystem.id).toEqual(-1);
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      expect(TestSystem.id).not.toEqual(-1);
      expect(system.id).not.toEqual(-1);
      expect(system.id).toEqual(TestSystem.id);
    }, 4);
  });

  it('should handle loading', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const spy = rs.spyOn(system, 'load');
      rig.ecs.systemManager.loadSystems();
      expect(spy).toHaveBeenCalled();
    });
  });

  it('should handle adding entities', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const spy = rs.spyOn(system, 'created');
      const entity = rig.ecs.createEntity();
      const comp = new TestComp();
      rig.ecs.addComponent(entity, comp);
      rig.ecs.resolveEntities();
      expect(spy).toHaveBeenCalled();
    });
  });

  it('should accept an entity again after it was removed', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const entity = rig.ecs.createEntity();
      system.addEntity(entity);
      expect(system.entities.count).toEqual(1);
      system.removeEntity(entity);
      expect(system.entities.count).toEqual(0);
      system.addEntity(entity);
      expect(system.entities.count).toEqual(1);
    });
  });

  it('should handle deleting entities', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const spy = rs.spyOn(system, 'deleted');
      const entity = rig.ecs.createEntity();
      const comp = new TestComp();
      rig.ecs.addComponent(entity, comp);
      expect(system.entities.count).toEqual(0);
      rig.ecs.resolveEntities();
      expect(system.entities.count).toEqual(1);
      rig.ecs.deleteEntity(entity);
      rig.ecs.resolveEntities();
      expect(system.entities.count).toEqual(0);
      expect(spy).toHaveBeenCalled();
    });
  });

  it('should handle adding entities', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const spy = rs.spyOn(system, 'added');
      const entity = rig.ecs.createEntity();
      rig.ecs.resolveEntities();
      expect(system.entities.count).toEqual(0);
      const comp = new TestComp();
      rig.ecs.addComponent(entity, comp);
      rig.ecs.resolveEntities();
      expect(system.entities.count).toEqual(1);
      expect(spy).toHaveBeenCalled();
    });
  });

  it('should handle removing entities', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const spy = rs.spyOn(system, 'removed');
      const entity = rig.ecs.createEntity();
      const comp = new TestComp();
      rig.ecs.addComponent(entity, comp);
      rig.ecs.resolveEntities();
      rig.ecs.removeComponent(comp);
      rig.ecs.resolveEntities();
      expect(spy).toHaveBeenCalled();
    });
  });

  it('should handle cleaning up', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const spy = rs.spyOn(system, 'cleanUp');
      const entity = rig.ecs.createEntity();
      const comp = new TestComp();
      rig.ecs.addComponent(entity, comp);
      rig.ecs.resolveEntities();
      expect(system.entities.contains(entity)).toBeTruthy();
      rig.ecs.cleanUp();
      expect(spy).toHaveBeenCalled();
      expect(system.entities.contains(entity)).toBeFalsy();
    });
  });

  it('should handle reset', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const spy = rs.spyOn(system, 'reset');
      const entity = rig.ecs.createEntity();
      const comp = new TestComp();
      rig.ecs.addComponent(entity, comp);
      rig.ecs.resolveEntities();
      expect(system.entities.contains(entity)).toBeTruthy();
      rig.ecs.reset();
      expect(spy).toHaveBeenCalled();
      expect(system.entities.contains(entity)).toBeFalsy();
    });
  });

  it('should be able to process', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const entity = rig.ecs.createEntity();
      const comp = new TestComp();
      rig.ecs.addComponent(entity, comp);
      rig.ecs.resolveEntities();
      const spy = rs.spyOn(system, 'process');
      rig.ecs.scheduleSystems();
      rig.ecs.runSystems();
      expect(spy).toHaveBeenCalled();
    });
  });

  it('should call begin and end during processing', () => {
    ecsRig((rig) => {
      const system = rig.ecs.systemManager.registerSystem(TestSystem, {});
      const entity = rig.ecs.createEntity();
      const comp = new TestComp();
      rig.ecs.addComponent(entity, comp);
      rig.ecs.resolveEntities();
      const spy = rs.spyOn(system, 'begin');
      const spy2 = rs.spyOn(system, 'end');
      rig.ecs.scheduleSystems();
      rig.ecs.runSystems();
      expect(spy).toHaveBeenCalled();
      expect(spy2).toHaveBeenCalled();
    });
  });
});
