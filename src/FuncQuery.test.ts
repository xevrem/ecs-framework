import { describe, expect, it } from '@rstest/core';
import { isNone, isOk, isSome } from 'onsreo';
import { Component } from './Component';
import { ecsRig } from './EcsRig';

describe('FuncQuery', () => {
  it('should handle running Functional Systems', () => {
    ecsRig((rig) => {
      class Foo extends Component {
        data!: number;
      }
      class Bar extends Component {
        data!: string;
      }
      rig.ecs.registerComponent(Foo);
      rig.ecs.registerComponent(Bar);

      rig.ecs.withSystem([[Foo], [Bar]], ({ query }) => {
        for (const [[foo, bar], _entity] of query.join()) {
          foo.data = 42;
          if (isSome(bar)) {
            bar.value.data = 'oh hi';
          }
        }
      });
      const _ent = rig.ecs.create().add(new Foo()).tag('foo').build();

      rig.init();
      rig.update();

      const foo = rig.ecs.getComponentByTag('foo', Foo);
      expect(isSome(foo)).toBe(true);
      expect(rig.ecs.hasComponentByTag('foo', Bar)).toBeFalsy();
      if (isSome(foo)) {
        expect(foo.value.data).toEqual(42);
      }
    }, 3);
  });

  it('should handle running Functional Add Systems', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const Bar = rig.makeComponentType<string>();

      rig.ecs.withAddSystem([[Foo, Bar]], ({ query }) => {
        for (const [[foo, bar], _entity] of query.join()) {
          foo.data = 42;
          bar.data = 'world';
        }
      });
      const entity = rig.ecs
        .create()
        .addWith(() => {
          const foo = new Foo();
          foo.data = 24;
          return foo;
        })
        .tag('foo')
        .build();

      rig.init();
      rig.update();

      expect(rig.ecs.hasComponentByTag('foo', Foo)).toBeTruthy();
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(24);
        } else {
          throw new Error('Expected Foo component');
        }
      }
      expect(rig.ecs.hasComponentByTag('foo', Bar)).toBeFalsy();
      const bar = new Bar();
      bar.data = 'hello';
      rig.addComponent(entity, bar);
      rig.update();
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(42);
        } else {
          throw new Error('Expected Foo component');
        }
      }
      expect(rig.ecs.hasComponentByTag('foo', Bar)).toBeTruthy();
      {
        const result = rig.ecs.getComponentByTag('foo', Bar);
        if (isSome(result)) {
          expect(result.value.data).toEqual('world');
        } else {
          throw new Error('Expected Bar component');
        }
      }
    });
  });

  it('should handle running Functional Create Systems', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.withCreateSystem([[Foo]], ({ query }) => {
        for (const [[foo], _entity] of query.join()) {
          foo.data = 42;
        }
      });
      rig.ecs.create().add(new Foo(24)).tag('foo').build();

      rig.init();
      // rig.update();
      expect(rig.ecs.hasComponentByTag('foo', Foo)).toBeTruthy();
      // data should be 24
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(24);
        } else {
          throw new Error('Expected Foo component');
        }
      }
      // create a new entity
      rig.ecs.create().add(new Foo(34)).tag('bar').build();
      // foo should still be 24
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(24);
        } else {
          throw new Error('Expected Foo component');
        }
      }
      {
        const result = rig.ecs.getComponentByTag('bar', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(34);
        } else {
          throw new Error('Expected Foo component');
        }
      }
      // run update
      rig.update();
      // foo should be 42
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(42);
        } else {
          throw new Error('Expected Foo component');
        }
      }
      // bar should be 42
      {
        const result = rig.ecs.getComponentByTag('bar', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(42);
        } else {
          throw new Error('Expected Foo component');
        }
      }
    });
  });

  it('should handle running Functional Delete Systems', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      let fooDelete = false;
      rig.ecs.withDeleteSystem([[Foo]], ({ query }) => {
        // delete systems should run over entities instead of join
        for (const [[foo], _entity] of query.join()) {
          if (foo.data === 24) fooDelete = true;
        }
      });

      rig.init();
      let entity = rig.ecs.create().add(new Foo(24)).tag('foo').build();
      rig.update();

      expect(rig.ecs.hasComponentByTag('foo', Foo)).toBeTruthy();
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(24);
        } else {
          throw new Error('Expected Foo component');
        }
      }
      expect(fooDelete).toBeFalsy();
      // now delete the entity
      rig.deleteEntity(entity);
      rig.update();
      // foo should be none
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        expect(isNone(result)).toBe(true);
      }
      // and deleted should be true
      expect(fooDelete).toBeTruthy();
      // now to show logic
      entity = rig.ecs.create().add(new Foo(42)).tag('foo').build();
      fooDelete = false;
      rig.update();

      expect(rig.ecs.hasComponentByTag('foo', Foo)).toBeTruthy();
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(42);
        } else {
          throw new Error('Expected Foo component');
        }
      }
      expect(fooDelete).toBeFalsy();
      // now delete the entity
      rig.deleteEntity(entity);
      rig.update();
      // foo should be none
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        expect(isNone(result)).toBe(true);
      }
      // but since foo.data didn't match, fooDelete should still be Falsy
      expect(fooDelete).toBeFalsy();
    });
  });

  it('should handle running Functional Update Systems', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      rig.ecs.withUpdateSystem([[Foo]], ({ query }) => {
        // delete systems should run over entities instead of join
        // as the join would not return anything
        for (const [[foo], _entity] of query.join()) {
          foo.data = 42;
        }
      });

      rig.init();
      rig.update();

      const entity = rig.ecs.create().add(new Foo(24)).tag('foo').build();
      rig.update();
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(42);
        } else {
          throw new Error('Expected Foo component');
        }
      }

      if (isOk(entity)) {
        const foo = rig.ecs.getComponent(entity.value, Foo);
        if (isSome(foo)) {
          foo.value.data = 24;
        }
      }

      rig.update();
      rig.update();
      rig.update();
      // should still be 24
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(42);
        } else {
          throw new Error('Expected Foo component');
        }
      }
      // now update the entity
      rig.updateByEntity(entity);
      rig.update();
      // now should equal 42
      {
        const result = rig.ecs.getComponentByTag('foo', Foo);
        if (isSome(result)) {
          expect(result.value.data).toEqual(42);
        } else {
          throw new Error('Expected Foo component');
        }
      }
    });
  });
});
