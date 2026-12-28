import { describe, expect, it } from '@rstest/core';
import { isNone, isSome } from 'onsreo';
import ecsRig from './EcsRig';
import EntityManager from './EntityManager';

describe('EntityManager', () => {
  it('should instantiate without crashing', () => {
    expect(() => new EntityManager()).not.toThrow();
  });

  it('should be able to create entities', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      expect(entity).toBeDefined();
      expect(isSome(rig.ecs.getEntity(entity.id))).toBe(true);
    });
  });

  it('should return none for a never-used id', () => {
    ecsRig((rig) => {
      expect(isNone(rig.ecs.getEntity(9999))).toBe(true);
    });
  });

  it('should be able to delete entities', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      expect(isSome(rig.ecs.getEntity(entity.id))).toBe(true);
      rig.ecs.entityManager.deleteEntity(entity);
      expect(isNone(rig.ecs.getEntity(entity.id))).toBe(true);
    });
  });

  it('should be able to re-use deleted entity ids', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      expect(isSome(rig.ecs.getEntity(entity.id))).toBe(true);
      rig.ecs.entityManager.deleteEntity(entity);
      expect(isNone(rig.ecs.getEntity(entity.id))).toBe(true);
      expect(rig.ecs.entityManager.oldIds).toContain(entity.id);
      const entity2 = rig.ecs.createEntity();
      expect(entity2.id).toEqual(entity.id);
    });
  });

  it('should prevent the double deletion of entities', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      expect(isSome(rig.ecs.getEntity(entity.id))).toBe(true);
      rig.ecs.entityManager.deleteEntity(entity);
      expect(isNone(rig.ecs.getEntity(entity.id))).toBe(true);
      expect(rig.ecs.entityManager.oldIds).toContain(entity.id);
      rig.ecs.entityManager.deleteEntity(entity);
      expect(rig.ecs.entityManager.oldIds).toHaveLength(1);
      const entity2 = rig.ecs.createEntity();
      expect(entity2.id).toEqual(entity.id);
      const entity3 = rig.ecs.createEntity();
      expect(entity3.id).not.toEqual(entity.id);
    });
  });

  it('should be able to cleanup', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      expect(isSome(rig.ecs.getEntity(entity.id))).toBe(true);
      rig.ecs.entityManager.cleanUp();
      expect(isNone(rig.ecs.getEntity(entity.id))).toBe(true);
    });
  });

  it('should return none after reset', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      expect(isSome(rig.ecs.getEntity(entity.id))).toBe(true);
      rig.ecs.entityManager.reset();
      expect(isNone(rig.ecs.getEntity(entity.id))).toBe(true);
    });
  });
});
