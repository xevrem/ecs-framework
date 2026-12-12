import { describe, expect, it } from '@rstest/core';
import { isNone, isSome } from 'onsreo';
import ecsRig from './EcsRig';
import { GroupManager } from './GroupManager';

const groupCount = (groupManager: GroupManager, name: string): number => {
  const group = groupManager.getGroup(name);
  if (!isSome(group)) {
    throw new Error(`expected group '${name}' to exist`);
  }
  return group.value.count;
};

describe('GroupManager', () => {
  it('should instantiate without crashing', () => {
    expect(() => new GroupManager()).not.toThrow();
  });

  it('should be able to add and get groups of entities', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      const entity2 = rig.ecs.createEntity();
      expect(isNone(rig.ecs.groupManager.getGroup('foo'))).toBe(true);
      rig.ecs.groupManager.addEntityToGroup('foo', entity);
      rig.ecs.groupManager.addEntityToGroup('foo', entity2);
      expect(isSome(rig.ecs.groupManager.getGroup('foo'))).toBe(true);
      expect(groupCount(rig.ecs.groupManager, 'foo')).toEqual(2);
    });
  });

  it('should keep one copy when the same entity is added twice', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      rig.ecs.groupManager.addEntityToGroup('foo', entity);
      rig.ecs.groupManager.addEntityToGroup('foo', entity);
      expect(groupCount(rig.ecs.groupManager, 'foo')).toEqual(1);
      const group = rig.ecs.groupManager.getGroup('foo');
      expect(isSome(group) && group.value.includes(entity)).toBe(true);
    });
  });

  it('should keep one copy when an entity is removed and added again', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      rig.ecs.groupManager.addEntityToGroup('foo', entity);
      rig.ecs.groupManager.deleteEntity(entity);
      rig.ecs.groupManager.addEntityToGroup('foo', entity);
      expect(groupCount(rig.ecs.groupManager, 'foo')).toEqual(1);
    });
  });

  it('should be able to delete entities', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      const entity2 = rig.ecs.createEntity();
      rig.ecs.groupManager.addEntityToGroup('foo', entity);
      rig.ecs.groupManager.addEntityToGroup('foo', entity2);
      expect(groupCount(rig.ecs.groupManager, 'foo')).toEqual(2);
      rig.ecs.groupManager.deleteEntity(entity);
      expect(groupCount(rig.ecs.groupManager, 'foo')).toEqual(1);
    });
  });

  it('should be able to remove groups', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      const entity2 = rig.ecs.createEntity();
      rig.ecs.groupManager.addEntityToGroup('foo', entity);
      rig.ecs.groupManager.addEntityToGroup('foo', entity2);
      expect(groupCount(rig.ecs.groupManager, 'foo')).toEqual(2);
      rig.ecs.groupManager.removeGroup('foo');
      expect(isNone(rig.ecs.groupManager.getGroup('foo'))).toBe(true);
    });
  });

  it('should be able to cleanUp', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      const entity2 = rig.ecs.createEntity();
      rig.ecs.groupManager.addEntityToGroup('foo', entity);
      rig.ecs.groupManager.addEntityToGroup('bar', entity2);
      expect(groupCount(rig.ecs.groupManager, 'foo')).toEqual(1);
      expect(groupCount(rig.ecs.groupManager, 'bar')).toEqual(1);
      rig.ecs.groupManager.cleanUp();
      expect(isNone(rig.ecs.groupManager.getGroup('foo'))).toBe(true);
      expect(isNone(rig.ecs.groupManager.getGroup('bar'))).toBe(true);
    });
  });
});
