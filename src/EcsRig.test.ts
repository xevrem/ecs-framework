import { describe, expect, it } from '@rstest/core';
import { err, isNone, isSome, none, ok, some } from 'onsreo';
import { Component } from './Component';
import { EcsRig, EcsRigError } from './EcsRig';
import type { Entity } from './Entity';
import { EntityBuildError } from './EntityBuilder';

describe('EcsRig', () => {
  describe('entity input forms', () => {
    it('addComponent accepts raw Entity, some(entity), and ok(entity)', () => {
      const rig = new EcsRig();
      class Foo extends Component {
        data!: number;
      }
      rig.ecs.registerComponent(Foo);

      // raw Entity
      const e1 = rig.ecs.createEntity();
      rig.addComponent(e1, new Foo());
      expect(rig.ecs.hasComponent(e1, Foo)).toBe(true);

      // some(entity)
      const e2 = rig.ecs.createEntity();
      rig.addComponent(some(e2), new Foo());
      expect(rig.ecs.hasComponent(e2, Foo)).toBe(true);

      // ok(entity)
      const e3 = rig.ecs.createEntity();
      rig.addComponent(ok(e3), new Foo());
      expect(rig.ecs.hasComponent(e3, Foo)).toBe(true);

      rig.destroy();
    });

    it('deleteEntity accepts raw Entity, some(entity), and ok(entity)', () => {
      const rig = new EcsRig();

      // raw Entity
      const e1 = rig.ecs.createEntity();
      rig.deleteEntity(e1);
      rig.ecs.resolveEntities();
      expect(isNone(rig.ecs.getEntity(e1.id))).toBe(true);

      // some(entity)
      const e2 = rig.ecs.createEntity();
      rig.deleteEntity(some(e2));
      rig.ecs.resolveEntities();
      expect(isNone(rig.ecs.getEntity(e2.id))).toBe(true);

      // ok(entity)
      const e3 = rig.ecs.createEntity();
      rig.deleteEntity(ok(e3));
      rig.ecs.resolveEntities();
      expect(isNone(rig.ecs.getEntity(e3.id))).toBe(true);

      rig.destroy();
    });

    it('getComponent accepts raw Entity, some(entity), and ok(entity)', () => {
      const rig = new EcsRig();
      class Foo extends Component {
        data!: number;
      }
      rig.ecs.registerComponent(Foo);

      // raw Entity
      const e1 = rig.ecs.createEntity();
      const f1 = new Foo();
      f1.data = 1;
      rig.ecs.addComponent(e1, f1);
      expect(rig.getComponent(e1, Foo)).toBe(f1);

      // some(entity)
      const e2 = rig.ecs.createEntity();
      const f2 = new Foo();
      f2.data = 2;
      rig.ecs.addComponent(e2, f2);
      expect(rig.getComponent(some(e2), Foo)).toBe(f2);

      // ok(entity)
      const e3 = rig.ecs.createEntity();
      const f3 = new Foo();
      f3.data = 3;
      rig.ecs.addComponent(e3, f3);
      expect(rig.getComponent(ok(e3), Foo)).toBe(f3);

      rig.destroy();
    });

    it('resolve accepts raw Entity, some(entity), and ok(entity)', () => {
      const rig = new EcsRig();

      // raw Entity
      const e1 = rig.ecs.createEntity();
      rig.ecs.resolveEntities();
      rig.resolve(e1);
      {
        const resolved = rig.ecs.resolving.get(e1.id);
        expect(isSome(resolved)).toBe(true);
        if (isSome(resolved)) expect(resolved.value[0]).toBe(e1);
      }

      // some(entity)
      const e2 = rig.ecs.createEntity();
      rig.ecs.resolveEntities();
      rig.resolve(some(e2));
      {
        const resolved = rig.ecs.resolving.get(e2.id);
        expect(isSome(resolved)).toBe(true);
        if (isSome(resolved)) expect(resolved.value[0]).toBe(e2);
      }

      // ok(entity)
      const e3 = rig.ecs.createEntity();
      rig.ecs.resolveEntities();
      rig.resolve(ok(e3));
      {
        const resolved = rig.ecs.resolving.get(e3.id);
        expect(isSome(resolved)).toBe(true);
        if (isSome(resolved)) expect(resolved.value[0]).toBe(e3);
      }

      rig.destroy();
    });

    it('updateByEntity accepts raw Entity, some(entity), and ok(entity)', () => {
      const rig = new EcsRig();
      class Foo extends Component {}
      rig.ecs.registerComponent(Foo);

      const updated: Entity[] = [];
      rig.ecs.withUpdateSystem([[Foo]], ({ query }) => {
        updated.push(...query.entities);
      });

      rig.init();

      // raw Entity
      const e1 = rig.ecs.createEntity();
      rig.ecs.addComponent(e1, new Foo());
      rig.ecs.resolveEntities();
      rig.updateByEntity(e1);
      rig.ecs.resolveEntities();
      rig.ecs.runSystems();
      expect(updated).toContain(e1);

      // some(entity)
      const e2 = rig.ecs.createEntity();
      rig.ecs.addComponent(e2, new Foo());
      rig.ecs.resolveEntities();
      rig.updateByEntity(some(e2));
      rig.ecs.resolveEntities();
      rig.ecs.runSystems();
      expect(updated).toContain(e2);

      // ok(entity)
      const e3 = rig.ecs.createEntity();
      rig.ecs.addComponent(e3, new Foo());
      rig.ecs.resolveEntities();
      rig.updateByEntity(ok(e3));
      rig.ecs.resolveEntities();
      rig.ecs.runSystems();
      expect(updated).toContain(e3);

      rig.destroy();
    });
  });

  describe('entity input failures', () => {
    it('addComponent throws for none() and err(...)', () => {
      const rig = new EcsRig();
      class Foo extends Component {}
      rig.ecs.registerComponent(Foo);

      expect(() => rig.addComponent(none(), new Foo())).toThrow(EcsRigError);
      expect(() => rig.addComponent(none(), new Foo())).toThrow(
        'ENTITY DOES NOT EXIST!',
      );
      expect(() =>
        rig.addComponent(err(new EntityBuildError('build failed')), new Foo()),
      ).toThrow(EcsRigError);

      rig.destroy();
    });

    it('deleteEntity throws for none() and err(...)', () => {
      const rig = new EcsRig();

      expect(() => rig.deleteEntity(none())).toThrow(EcsRigError);
      expect(() => rig.deleteEntity(none())).toThrow('ENTITY DOES NOT EXIST!');
      expect(() =>
        rig.deleteEntity(err(new EntityBuildError('build failed'))),
      ).toThrow(EcsRigError);

      rig.destroy();
    });

    it('getComponent throws for none() and err(...)', () => {
      const rig = new EcsRig();
      class Foo extends Component {}
      rig.ecs.registerComponent(Foo);

      expect(() => rig.getComponent(none(), Foo)).toThrow(EcsRigError);
      expect(() => rig.getComponent(none(), Foo)).toThrow(
        'ENTITY DOES NOT EXIST!',
      );
      expect(() =>
        rig.getComponent(err(new EntityBuildError('build failed')), Foo),
      ).toThrow(EcsRigError);

      rig.destroy();
    });

    it('resolve throws for none() and err(...)', () => {
      const rig = new EcsRig();

      expect(() => rig.resolve(none())).toThrow(EcsRigError);
      expect(() => rig.resolve(none())).toThrow('ENTITY DOES NOT EXIST!');
      expect(() =>
        rig.resolve(err(new EntityBuildError('build failed'))),
      ).toThrow(EcsRigError);

      rig.destroy();
    });

    it('updateByEntity throws for none() and err(...)', () => {
      const rig = new EcsRig();

      expect(() => rig.updateByEntity(none())).toThrow(EcsRigError);
      expect(() => rig.updateByEntity(none())).toThrow(
        'ENTITY DOES NOT EXIST!',
      );
      expect(() =>
        rig.updateByEntity(err(new EntityBuildError('build failed'))),
      ).toThrow(EcsRigError);

      rig.destroy();
    });

    it('throws EcsRigError with generic message for non-EntityBuildError err(...)', () => {
      const rig = new EcsRig();

      expect(() =>
        rig.resolve(err('string error' as unknown as EntityBuildError)),
      ).toThrow(EcsRigError);
      expect(() =>
        rig.resolve(err('string error' as unknown as EntityBuildError)),
      ).toThrow('IS ERROR, NOT ENTITY:');

      rig.destroy();
    });
  });

  describe('getComponent', () => {
    it('returns the component instance, not a wrapper', () => {
      const rig = new EcsRig();
      class Foo extends Component {
        data!: number;
      }
      rig.ecs.registerComponent(Foo);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      foo.data = 42;
      rig.ecs.addComponent(entity, foo);

      const result = rig.getComponent(entity, Foo);
      expect(result).toBe(foo);
      expect(result.data).toBe(42);

      rig.destroy();
    });

    it('throws EcsRigError when the entity does not have the component', () => {
      const rig = new EcsRig();
      class Foo extends Component {}
      class Bar extends Component {}
      rig.ecs.registerComponent(Foo);
      rig.ecs.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, new Foo());

      expect(() => rig.getComponent(entity, Bar)).toThrow(EcsRigError);
      expect(() => rig.getComponent(entity, Bar)).toThrow(
        'COMPONENT DOES NOT EXIST!',
      );

      rig.destroy();
    });
  });

  describe('getComponentByTag', () => {
    it('returns the component instance when the tagged entity has the component', () => {
      const rig = new EcsRig();
      class Foo extends Component {
        data!: number;
      }
      rig.ecs.registerComponent(Foo);
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      foo.data = 42;
      rig.ecs.addComponent(entity, foo);
      rig.ecs.tagManager.tagEntity('foo', entity);

      const result = rig.getComponentByTag('foo', Foo);
      expect(result).toBe(foo);
      expect(result.data).toBe(42);

      rig.destroy();
    });

    it('throws EcsRigError when the tag has no entity', () => {
      const rig = new EcsRig();
      class Foo extends Component {}
      rig.ecs.registerComponent(Foo);

      expect(() => rig.getComponentByTag('missing', Foo)).toThrow(EcsRigError);
      expect(() => rig.getComponentByTag('missing', Foo)).toThrow(
        'ENTITY DOES NOT EXIST!',
      );

      rig.destroy();
    });

    it('throws EcsRigError when the tagged entity does not have the component', () => {
      const rig = new EcsRig();
      class Foo extends Component {}
      class Bar extends Component {}
      rig.ecs.registerComponent(Foo);
      rig.ecs.registerComponent(Bar);
      const entity = rig.ecs.createEntity();
      rig.ecs.addComponent(entity, new Foo());
      rig.ecs.tagManager.tagEntity('foo', entity);

      expect(() => rig.getComponentByTag('foo', Bar)).toThrow(EcsRigError);
      expect(() => rig.getComponentByTag('foo', Bar)).toThrow(
        'COMPONENT DOES NOT EXIST!',
      );

      rig.destroy();
    });
  });

  describe('makeComponentType', () => {
    it('returns a class that extends Component directly', () => {
      const rig = new EcsRig();
      const Foo = rig.makeComponentType();

      expect(Object.getPrototypeOf(Foo)).toBe(Component);

      rig.destroy();
    });

    it('returns a registered component class', () => {
      const rig = new EcsRig();
      const Foo = rig.makeComponentType();
      const entity = rig.ecs.createEntity();
      const foo = new Foo();
      rig.ecs.addComponent(entity, foo);

      expect(rig.ecs.hasComponent(entity, Foo)).toBe(true);

      rig.destroy();
    });

    it('constructor takes an optional data value and data keeps its type', () => {
      const rig = new EcsRig();

      const Foo = rig.makeComponentType();
      const foo1 = new Foo();
      expect(foo1.data).toBeUndefined();
      const foo2 = new Foo(42);
      expect(foo2.data).toBe(42);
      const foo3 = new Foo(0);
      expect(foo3.data).toBe(0);

      const Bar = rig.makeComponentType<string>();
      const bar1 = new Bar();
      expect(bar1.data).toBeUndefined();
      const bar2 = new Bar('hello');
      expect(bar2.data).toBe('hello');
      const bar3 = new Bar('');
      expect(bar3.data).toBe('');

      const Baz = rig.makeComponentType<boolean>();
      const baz1 = new Baz(false);
      expect(baz1.data).toBe(false);

      rig.destroy();
    });
  });
});
