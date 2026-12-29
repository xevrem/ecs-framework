import { expect } from '@rstest/core';
import {
  isOk,
  isOptional,
  isResult,
  isSome,
  type Optional,
  type Result,
} from 'onsreo';
import type { Bag } from './Bag';
import { Component } from './Component';
import { EcsInstance } from './EcsInstance';
import type { Entity } from './Entity';
import { EntityBuildError } from './EntityBuilder';
import { EntitySystem } from './EntitySystem';
import type { Query } from './Query';
import type { SystemToRegister } from './SystemManager';
import type { ComponentOptionTuple, ComponentTuple } from './types';

type EntityInput = Entity | Optional<Entity> | Result<Entity, EntityBuildError>;

type SystemQuery<
  Needed extends ComponentTuple,
  Optional extends ComponentOptionTuple = [],
  Unwanted extends ComponentTuple = [],
> = {
  needed: [...Needed];
  optional?: [...Optional];
  unwanted?: [...Unwanted];
};

export class EcsRigError extends Error {
  constructor(message: string, options?: ErrorOptions & { cause: unknown }) {
    if (options?.cause) {
      super(message, {
        cause: options.cause,
      });
    } else {
      super(message, options);
    }
  }
}

export class EcsRig {
  ecs: EcsInstance;
  log: typeof console.log;

  constructor() {
    this.ecs = new EcsInstance();
    this.log = console.log;
  }

  destroy() {
    this.ecs.cleanUp();
  }

  init(): void {
    this.ecs.initializeSystems();
    this.ecs.initialResolve();
    this.ecs.loadSystems();
    this.ecs.initialCreate();
    this.ecs.scheduleSystems();
  }

  private unwrapEntity(entity: EntityInput): Entity {
    if (isOptional(entity)) {
      if (isSome(entity)) return entity.value;
      throw new EcsRigError('ENTITY DOES NOT EXIST!');
    }
    if (isResult(entity)) {
      if (isOk(entity)) return entity.value;
      const buildError = entity.value;
      if (buildError instanceof EntityBuildError) {
        throw new EcsRigError(
          `ENTITY HAS BUILD ERROR:\n${buildError.message}`,
          {
            cause: buildError.cause,
          },
        );
      }
      throw new EcsRigError('IS ERROR, NOT ENTITY:', { cause: buildError });
    }
    return entity;
  }

  addComponent<C extends Component>(
    entity: EntityInput,
    component: C,
    auto: boolean = false,
  ) {
    this.ecs.addComponent(this.unwrapEntity(entity), component, auto);
  }

  deleteEntity(entity: EntityInput) {
    this.ecs.deleteEntity(this.unwrapEntity(entity));
  }

  getComponent<C extends typeof Component>(
    entity: EntityInput,
    componentType: C,
  ): InstanceType<C> {
    const comp = this.ecs.getComponent(
      this.unwrapEntity(entity),
      componentType,
    );
    if (isSome(comp)) return comp.value;
    throw new EcsRigError('COMPONENT DOES NOT EXIST!');
  }

  getComponentByTag<C extends typeof Component>(tag: string, componentType: C) {
    const entity = this.ecs.getEntityByTag(tag);
    return this.getComponent(entity, componentType);
  }

  makeComponentType<T = number>() {
    class Foo extends Component {
      data!: T;
      constructor(data?: T) {
        super();
        if (data !== undefined) {
          this.data = data;
        }
      }
    }
    this.ecs.registerComponent(Foo);
    return Foo;
  }

  makeSystemType<
    Props extends object,
    Needed extends ComponentTuple,
    Optional extends ComponentOptionTuple = [],
    Unwanted extends ComponentTuple = [],
  >(query: SystemQuery<Needed, Optional, Unwanted>): SystemToRegister<Props> {
    class System extends EntitySystem<Props, Needed, Optional, Unwanted> {
      needed = query.needed;
      optional = query.optional || ([] as unknown as [...Optional]);
      unwanted = query.unwanted || ([] as unknown as [...Unwanted]);
      initialize(): void {}
      load(_entities: Bag<Entity>): void {}
      created(_entity: Entity): void {}
      deleted(_entity: Entity): void {}
      added(_entity: Entity): void {}
      removed(_entity: Entity): void {}
      cleanUp(_entities: Bag<Entity>): void {}
      reset(): void {}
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
    return System as unknown as SystemToRegister<Props>;
  }

  resolve(entity: EntityInput) {
    this.ecs.resolve(this.unwrapEntity(entity));
  }

  update(time: number = performance.now()): void {
    this.ecs.updateTime(time);
    this.ecs.resolveEntities();
    this.ecs.runSystems();
  }

  updateByEntity(entity: EntityInput) {
    this.ecs.updateByEntity(this.unwrapEntity(entity));
  }
}

export declare type EcsRigCallback = (rig: EcsRig) => void;

export function ecsRig(
  callback: EcsRigCallback,
  assertions: number = -1,
): void {
  const rig = new EcsRig();

  try {
    callback(rig);
  } catch (cause) {
    if (cause instanceof Error) {
      throw new EcsRigError(
        `EXCEPTION ENCOUNTERED IN ECSRIG: \n${cause.message}`,
        {
          cause,
        },
      );
    } else {
      throw cause;
    }
  } finally {
    if (assertions > 0) {
      expect.assertions(assertions);
    }
    rig.destroy();
  }
}

export default ecsRig;
