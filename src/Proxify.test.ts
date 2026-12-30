import { describe, expect, it, rs } from '@rstest/core';
import { isOk, isSome } from 'onsreo';
import type { Component } from './Component';
import ecsRig from './EcsRig';
import { proxify } from './Proxify';

describe('Proxify', () => {
  it('skips ignored properties but tracks changes in array items', () => {
    ecsRig(({ ecs }) => {
      const update = rs.spyOn(ecs, 'update').mockImplementation(() => {});
      const source = { metadata: { name: '' }, items: [{ count: 0 }] };
      const proxy = proxify(source, ecs, ['metadata']);

      try {
        proxy.metadata.name = 'example';
        expect(update).not.toHaveBeenCalled();

        proxy.items[0].count++;
        expect(update).toHaveBeenCalledTimes(1);
        expect(update).toHaveBeenCalledWith(source);
      } finally {
        update.mockRestore();
      }
    });
  });

  it('proxify should cause auto-updates on property set', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const Bar = rig.makeComponentType<{ a: { b: { c: number } } }>();
      rig.init();
      rig.update();

      const ignoredProps: (keyof Component)[] = ['type', 'owner'];

      const entity = rig.ecs
        .create()
        .add(proxify(new Foo(), rig.ecs, ignoredProps))
        .addWith(() => {
          const bar = new Bar();
          bar.data = { a: { b: { c: 0 } } };
          return proxify(bar, rig.ecs, ignoredProps);
        })
        .tag('foo')
        .build();

      rig.update();

      expect(rig.ecs.updating.count).toEqual(0);

      const foo = rig.getComponent(entity, Foo);
      foo.data = 344;
      expect(rig.ecs.updating.count).toEqual(1);
      const bar = rig.getComponent(entity, Bar);
      bar.data.a.b.c = 42;
      // only one entity is updating
      expect(rig.ecs.updating.count).toEqual(1);
      // but two components should be updating
      if (isOk(entity)) {
        const entityUpdates = rig.ecs.updating.get(entity.value.id);
        if (isSome(entityUpdates)) {
          expect(entityUpdates.value.count).toEqual(2);
          const fooUpdate = entityUpdates.value.get(foo.type);
          if (isSome(fooUpdate)) {
            expect(fooUpdate.value[0]).toEqual(foo);
          } else {
            throw new Error('Expected foo update');
          }
          const barUpdate = entityUpdates.value.get(bar.type);
          if (isSome(barUpdate)) {
            expect(barUpdate.value[0]).toEqual(bar);
          } else {
            throw new Error('Expected bar update');
          }
        } else {
          throw new Error('Expected entity updates');
        }
      }

      // updat should of course reset
      rig.update();
      expect(rig.ecs.updating.count).toEqual(0);
    }, 7);
  });

  it('proxify should cause auto-updates on property set when entity builder set to autoUpdate', () => {
    ecsRig((rig) => {
      const Foo = rig.makeComponentType();
      const Bar = rig.makeComponentType<{ a: { b: { c: number } } }>();
      rig.init();
      rig.update();

      const entity = rig.ecs
        .create()
        .add(new Foo(), true)
        .addWith((_b) => {
          const bar = new Bar();
          bar.data = { a: { b: { c: 0 } } };
          return bar;
        }, true)
        .tag('foo')
        .build();

      rig.update();

      expect(rig.ecs.updating.count).toEqual(0);

      const foo = rig.getComponent(entity, Foo);
      foo.data = 344;
      expect(rig.ecs.updating.count).toEqual(1);
      const bar = rig.getComponent(entity, Bar);
      bar.data.a.b.c = 42;
      // only one entity is updating
      expect(rig.ecs.updating.count).toEqual(1);
      // but two components should be updating
      if (isOk(entity)) {
        const entityUpdates = rig.ecs.updating.get(entity.value.id);
        if (isSome(entityUpdates)) {
          expect(entityUpdates.value.count).toEqual(2);
          const fooUpdate = entityUpdates.value.get(foo.type);
          if (isSome(fooUpdate)) {
            expect(fooUpdate.value[0]).toEqual(foo);
          } else {
            throw new Error('Expected foo update');
          }
          const barUpdate = entityUpdates.value.get(bar.type);
          if (isSome(barUpdate)) {
            expect(barUpdate.value[0]).toEqual(bar);
          } else {
            throw new Error('Expected bar update');
          }
        } else {
          throw new Error('Expected entity updates');
        }
      }

      // updat should of course reset
      rig.update();
      expect(rig.ecs.updating.count).toEqual(0);
    }, 7);
  });
});
