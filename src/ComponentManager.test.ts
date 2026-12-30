import { describe, expect, it } from '@rstest/core';
import { isNone, isSome, none, some } from 'onsreo';
import { Component } from './Component';
import { ComponentManager } from './ComponentManager';
import { EcsInstance } from './EcsInstance';
import ecsRig from './EcsRig';

describe('ComponentManager', () => {
  it('should initialize without crashing', () => {
    const ecs = new EcsInstance();
    expect(() => new ComponentManager(ecs)).not.toThrow();
  });

  it('should handle registering a component', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      expect(foo.type).toEqual(Foo.type);
      expect(Foo.type).not.toEqual(Component.type);
    });
  });

  it('should not change type assignment on re-register', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      expect(foo.type).toEqual(Foo.type);
      expect(Foo.type).not.toEqual(Component.type);
      const compType = foo.type;
      rig.ecs.componentManager.registerComponent(Foo);
      expect(foo.type).toEqual(compType);
    });
  });

  it('should handle adding components to entities', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      const entity = rig.ecs.createEntity();
      expect(rig.ecs.componentManager.getComponent(entity, Foo)).toEqual(
        none(),
      );
      rig.ecs.componentManager.addComponent(entity, foo);
      const comp = rig.ecs.componentManager.getComponent(entity, Foo);
      expect(comp).toBeDefined();
      expect(comp).toEqual(some(foo));
    });
  });

  it('should handle removing components from entities', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      const entity = rig.ecs.createEntity();
      rig.ecs.componentManager.addComponent(entity, foo);
      expect(rig.ecs.componentManager.getComponent(entity, Foo)).toBeDefined();
      rig.ecs.componentManager.removeComponent(foo);
      expect(rig.ecs.componentManager.getComponent(entity, Foo)).toEqual(
        none(),
      );
    });
  });

  it('should report a removed component as absent', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      const entity = rig.ecs.createEntity();
      rig.ecs.componentManager.addComponent(entity, foo);
      expect(
        rig.ecs.componentManager.hasComponentOfTypeId(entity, foo.type),
      ).toBe(true);
      expect(
        rig.ecs.componentManager.hasComponentByIdOfTypeId(entity.id, foo.type),
      ).toBe(true);
      rig.ecs.componentManager.removeComponent(foo);
      expect(
        rig.ecs.componentManager.hasComponentOfTypeId(entity, foo.type),
      ).toBe(false);
      expect(
        rig.ecs.componentManager.hasComponentByIdOfTypeId(entity.id, foo.type),
      ).toBe(false);
    });
  });

  it('should delete components when entity is deleted', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      const entity = rig.ecs.createEntity();
      rig.ecs.componentManager.addComponent(entity, foo);
      expect(rig.ecs.componentManager.getComponent(entity, Foo)).toBeDefined();
      rig.ecs.componentManager.deleteEntity(entity);
      expect(rig.ecs.componentManager.getComponent(entity, Foo)).toEqual(
        none(),
      );
    });
  });

  it('should be able to check if an entity has a component', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const foo = new Foo();
      const entity = rig.ecs.createEntity();
      rig.ecs.componentManager.addComponent(entity, foo);
      rig.ecs.tagManager.tagEntity('tag', entity);
      expect(
        rig.ecs.componentManager.hasComponentOfTypeId(entity, foo.type),
      ).toBeTruthy();
      expect(
        rig.ecs.componentManager.hasComponentOfTypeId(entity, Bar.type),
      ).toBeFalsy();
      expect(
        rig.ecs.componentManager.hasComponentByIdOfTypeId(entity.id, foo.type),
      ).toBeTruthy();
      expect(
        rig.ecs.componentManager.hasComponentByIdOfTypeId(entity.id, Bar.type),
      ).toBeFalsy();
      expect(rig.ecs.tagManager.getEntityByTag('tag')).toEqual(some(entity));
      expect(
        rig.ecs.componentManager.hasComponentByTagOfTypeId('tag', foo.type),
      ).toBeTruthy();
    });
  });

  it('should handle cleanup', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const foo = new Foo();
      const entity = rig.ecs.createEntity();
      rig.ecs.componentManager.addComponent(entity, foo);
      expect(rig.ecs.componentManager.getComponent(entity, Foo)).toBeDefined();
      rig.ecs.componentManager.cleanUp();
      expect(rig.ecs.componentManager.getComponent(entity, Foo)).toEqual(
        none(),
      );
    });
  });

  it('should check hasComponent with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      rig.ecs.componentManager.addComponent(entity, new Foo());
      expect(rig.ecs.componentManager.hasComponent(entity, Foo)).toBe(true);
      expect(rig.ecs.componentManager.hasComponent(entity, Bar)).toBe(false);
    });
  });

  it('should check hasComponentById with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      rig.ecs.componentManager.addComponent(entity, new Foo());
      expect(rig.ecs.componentManager.hasComponentById(entity.id, Foo)).toBe(
        true,
      );
      expect(rig.ecs.componentManager.hasComponentById(entity.id, Bar)).toBe(
        false,
      );
    });
  });

  it('should check hasComponentByTag with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const Bar = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      rig.ecs.componentManager.addComponent(entity, new Foo());
      rig.ecs.tagManager.tagEntity('tag1', entity);
      expect(rig.ecs.componentManager.hasComponentByTag('tag1', Foo)).toBe(
        true,
      );
      expect(rig.ecs.componentManager.hasComponentByTag('tag1', Bar)).toBe(
        false,
      );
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
      rig.ecs.componentManager.addComponent(entity, foo);
      const result = rig.ecs.componentManager.getComponentById(entity.id, Foo);
      expect(isSome(result)).toBe(true);
      if (isSome(result)) expect(result.value).toBe(foo);
      expect(
        isNone(rig.ecs.componentManager.getComponentById(entity.id, Bar)),
      ).toBe(true);
    });
  });

  it('should getComponentsByType with a component class', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.componentManager.registerComponent(Foo);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      rig.ecs.componentManager.addComponent(entity, foo);
      const result = rig.ecs.componentManager.getComponentsByType(Foo);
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
      const result = rig.ecs.componentManager.getComponentsByType(Unregistered);
      expect(isNone(result)).toBe(true);
    });
  });

  it('should return none from getComponentById for an unregistered class', () => {
    ecsRig((rig) => {
      class Unregistered extends Component {}
      const entity = rig.ecs.createEntity();
      const result = rig.ecs.componentManager.getComponentById(
        entity.id,
        Unregistered,
      );
      expect(isNone(result)).toBe(true);
    });
  });

  it('should return false from hasComponent for an unregistered class', () => {
    ecsRig((rig) => {
      class Unregistered extends Component {}
      const entity = rig.ecs.createEntity();
      expect(rig.ecs.componentManager.hasComponent(entity, Unregistered)).toBe(
        false,
      );
    });
  });

  it('should return false from hasComponentById for an unregistered class', () => {
    ecsRig((rig) => {
      class Unregistered extends Component {}
      const entity = rig.ecs.createEntity();
      expect(
        rig.ecs.componentManager.hasComponentById(entity.id, Unregistered),
      ).toBe(false);
    });
  });

  it('should return false from hasComponentByTag for an unregistered class', () => {
    ecsRig((rig) => {
      class Unregistered extends Component {}
      const entity = rig.ecs.createEntity();
      rig.ecs.tagManager.tagEntity('tag1', entity);
      expect(
        rig.ecs.componentManager.hasComponentByTag('tag1', Unregistered),
      ).toBe(false);
    });
  });

  describe('teardown of same-named component classes', () => {
    const makeFoo = () => {
      class Foo extends Component {}
      return Foo;
    };

    it('should reset every registered component class on cleanUp and assign distinct type ids in the next instance', () => {
      const Foo1 = makeFoo();
      const Foo2 = makeFoo();
      class Bar extends Component {}

      const ecs1 = new EcsInstance();
      try {
        ecs1.registerComponent(Foo1);
        ecs1.registerComponent(Foo2);
        expect(Foo1.type).toBe(0);
        expect(Foo2.type).toBe(1);
      } finally {
        ecs1.cleanUp();
      }
      expect(Foo1.type).toBe(-1);
      expect(Foo2.type).toBe(-1);

      const ecs2 = new EcsInstance();
      try {
        ecs2.registerComponent(Bar);
        ecs2.registerComponent(Foo1);
        ecs2.registerComponent(Foo2);
        expect([Bar.type, Foo1.type, Foo2.type]).toEqual([0, 1, 2]);
      } finally {
        ecs2.cleanUp();
      }
    });

    it('should reset every registered component class on destroy and assign distinct type ids in the next instance', () => {
      const Foo1 = makeFoo();
      const Foo2 = makeFoo();
      class Bar extends Component {}

      const ecs1 = new EcsInstance();
      try {
        ecs1.registerComponent(Foo1);
        ecs1.registerComponent(Foo2);
        expect(Foo1.type).toBe(0);
        expect(Foo2.type).toBe(1);
      } finally {
        ecs1.destroy();
      }
      expect(Foo1.type).toBe(-1);
      expect(Foo2.type).toBe(-1);

      const ecs2 = new EcsInstance();
      try {
        ecs2.registerComponent(Bar);
        ecs2.registerComponent(Foo1);
        ecs2.registerComponent(Foo2);
        expect([Bar.type, Foo1.type, Foo2.type]).toEqual([0, 1, 2]);
      } finally {
        ecs2.destroy();
      }
    });
  });
});
