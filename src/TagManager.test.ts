import { describe, expect, it } from '@rstest/core';
import { none, some } from 'onsreo';
import ecsRig from './EcsRig';
import { TagManager } from './TagManager';

describe('TagManager', () => {
  it('should instantiate without crashing', () => {
    expect(() => new TagManager()).not.toThrow();
  });

  it('should should be able to tag and get an entity', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      rig.ecs.tagManager.tagEntity('foo', entity);
      expect(rig.ecs.tagManager.getEntityByTag('foo')).toEqual(some(entity));
    });
  });

  it('should be able to delete an entity', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      rig.ecs.tagManager.tagEntity('foo', entity);
      expect(rig.ecs.tagManager.getEntityByTag('foo')).toEqual(some(entity));
      rig.ecs.tagManager.deleteEntity(entity);
      expect(rig.ecs.tagManager.getEntityByTag('foo')).toEqual(none());
    });
  });

  it('should be able to remove a tag', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      rig.ecs.tagManager.tagEntity('foo', entity);
      expect(rig.ecs.tagManager.getEntityByTag('foo')).toEqual(some(entity));
      rig.ecs.tagManager.removeTag('foo');
      expect(rig.ecs.tagManager.getEntityByTag('foo')).toEqual(none());
    });
  });

  it('should be able to cleanup', () => {
    ecsRig((rig) => {
      const entity = rig.ecs.createEntity();
      rig.ecs.tagManager.tagEntity('foo', entity);
      expect(rig.ecs.tagManager.getEntityByTag('foo')).toEqual(some(entity));
      rig.ecs.tagManager.cleanUp();
      expect(rig.ecs.tagManager.getEntityByTag('foo')).toEqual(none());
    });
  });

  describe('tagExists', () => {
    it('should return false for a tag that was never used', () => {
      const tm = new TagManager();
      expect(tm.tagExists('missing')).toBe(false);
      expect(tm.tagExists('size')).toBe(false);
      expect(tm.tagExists('has')).toBe(false);
    });

    it('should return true after tagEntity', () => {
      ecsRig((rig) => {
        const entity = rig.ecs.createEntity();
        rig.ecs.tagManager.tagEntity('player', entity);
        expect(rig.ecs.tagManager.tagExists('player')).toBe(true);
      });
    });

    it('should return false after removeTag', () => {
      ecsRig((rig) => {
        const entity = rig.ecs.createEntity();
        rig.ecs.tagManager.tagEntity('player', entity);
        expect(rig.ecs.tagManager.tagExists('player')).toBe(true);
        rig.ecs.tagManager.removeTag('player');
        expect(rig.ecs.tagManager.tagExists('player')).toBe(false);
      });
    });

    it('should return false after deleteEntity', () => {
      ecsRig((rig) => {
        const entity = rig.ecs.createEntity();
        const other = rig.ecs.createEntity();
        rig.ecs.tagManager.tagEntity('player', entity);
        rig.ecs.tagManager.tagEntity('hero', entity);
        rig.ecs.tagManager.tagEntity('enemy', other);

        rig.ecs.tagManager.deleteEntity(entity);

        expect(rig.ecs.tagManager.tagExists('player')).toBe(false);
        expect(rig.ecs.tagManager.tagExists('hero')).toBe(false);
        expect(rig.ecs.tagManager.tagExists('enemy')).toBe(true);
      });
    });

    it('should return false after cleanUp', () => {
      ecsRig((rig) => {
        const entity = rig.ecs.createEntity();
        rig.ecs.tagManager.tagEntity('player', entity);
        expect(rig.ecs.tagManager.tagExists('player')).toBe(true);
        rig.ecs.tagManager.cleanUp();
        expect(rig.ecs.tagManager.tagExists('player')).toBe(false);
      });
    });
  });
});
