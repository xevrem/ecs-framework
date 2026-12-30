import { ArrayUtils } from 'evjkit';
import { isSome, isSomeish, type Optional, optional } from 'onsreo';
import type { Bag } from './Bag';
import type { Component } from './Component';
import type { EcsInstance } from './EcsInstance';
import type { Entity } from './Entity';
import type {
  AnySystem,
  EntitySystem,
  EntitySystemArgs,
  EntitySytemComponents,
  SystemRegistrationArgs,
} from './EntitySystem';
import { FuncQuery, type QueryFunc } from './FuncQuery';
import type {
  ComponentOptionTuple,
  ComponentTuple,
  SmartResolve,
  SmartUpdate,
} from './types';

export declare type SystemToRegister<
  Props extends object = object,
  Needed extends ComponentTuple = [...ComponentTuple],
  Optional extends ComponentOptionTuple = [...ComponentOptionTuple],
  Unwanted extends ComponentTuple = [...ComponentTuple],
  Mutated extends ComponentTuple = [...ComponentTuple],
  ES extends EntitySystem<
    Props,
    Needed,
    Optional,
    Unwanted,
    Mutated
  > = EntitySystem<Props, Needed, Optional, Unwanted, Mutated>,
> = new (
  // args: SystemRegistrationArgs<Props> & EntitySytemComponents<Needed, Optional, Unwanted, Mutated>,
  props: EntitySystemArgs<Props, Needed, Optional, Unwanted, Mutated>,
  // props: ESA,
) => ES;

export declare type FuncQuerySysEntry<
  Needed extends ComponentTuple = [...ComponentTuple],
  Optional extends ComponentOptionTuple = [...ComponentOptionTuple],
  Unwanted extends ComponentTuple = [...ComponentTuple],
> = {
  func: QueryFunc<Needed, Optional, Unwanted>;
  query: FuncQuery<Needed, Optional, Unwanted>;
};

export class SystemManager {
  private _ecsInstance: EcsInstance;
  private _staticSystems: AnySystem[];
  private _reactiveSystems: AnySystem[];
  private _systemTypes: Map<string, AnySystem> = new Map();
  private _systems?: AnySystem[];
  private _nextId: number;
  private _functionalSystems: FuncQuerySysEntry[] = [];
  private _functionalAddSystems: FuncQuerySysEntry[] = [];
  private _functionalCreateSystems: FuncQuerySysEntry[] = [];
  private _functionalDeleteSystems: FuncQuerySysEntry[] = [];
  private _functionalUpdateSystems: FuncQuerySysEntry[] = [];

  constructor(ecsInstance: EcsInstance) {
    this._ecsInstance = ecsInstance;
    this._staticSystems = [];
    this._reactiveSystems = [];
    this._nextId = 0;
  }

  /**
   * an array of the currently managed systems
   * cached until the next registration or cleanup
   */
  get systems(): AnySystem[] {
    if (this._systems) return this._systems;
    this._systems = this._staticSystems.concat(this._reactiveSystems);
    return this._systems;
  }

  /**
   * WARNING this is a debug function
   * get the system registered by the specified class name
   * @param name class name of the registered system
   * @returns the registered system with the given name, or none if not registered
   */
  getSystemByTypeName<T extends AnySystem>(name: string): Optional<T> {
    return optional(this._systemTypes.get(name) as T | undefined);
  }

  /**
   * register a given system class
   * @param System the system class to register
   * @param args the system registration arguments
   * @returns a reference to the registered system
   */
  registerSystem<Props extends object>(
    System: SystemToRegister<Props>,
    args: SystemRegistrationArgs<Props>,
  ): AnySystem<Props> {
    const props = {
      id: this._nextId++,
      ecsInstance: this._ecsInstance,
      ...args,
    };
    const system = new System(props as any);

    system.buildQuery();

    system.componentTypes.forEach((component) => {
      isSomeish(component) &&
        this._ecsInstance.componentManager.registerComponent(
          component as unknown as typeof Component,
        );
    });
    if (system.isReactive) {
      this._reactiveSystems.push(system);
    } else {
      this._staticSystems.push(system);
    }
    this._systems = undefined;
    this._systemTypes.set(system.constructor.name, system);
    return system;
  }

  /**
   * initialize all registered systems
   */
  initializeSystems(): void {
    const systems = this.systems;
    for (let i = systems.length; i--; ) {
      this.systems[i].initialize?.();
    }
  }

  /**
   * load all registered systems
   */
  loadSystems(): void {
    const systems = this.systems;
    for (let i = systems.length; i--; ) {
      const system = this.systems[i];
      system.load?.(system.entities);
    }
  }

  initialResolve(entity: Entity): void {
    const systems = this.systems;
    for (let i = systems.length; i--; ) {
      const system = this.systems[i];
      if (system.query.validate(entity)) {
        system.initialResolve(entity);
      }
    }
  }

  initialCreate(entity: Entity): void {
    const systems = this.systems;
    for (let i = systems.length; i--; ) {
      const system = this.systems[i];
      system.query.validate(entity) && system.initialCreate(entity);
    }
  }

  /**
   * attempt to add the created entity to all registered systems
   * @param entity the entity to add
   */
  createEntity(entity: Entity): void {
    // since this is performance critical, we do each system explicitly
    // rather than using `this.systems`
    for (let i = this._staticSystems.length; i--; ) {
      const system = this._staticSystems[i];
      system.query.validate(entity) && system.createEntity(entity);
    }
    for (let i = this._reactiveSystems.length; i--; ) {
      const system = this._reactiveSystems[i];
      system.query.validate(entity) && system.createEntity(entity);
    }
    for (let i = this._functionalCreateSystems.length; i--; ) {
      const { query } = this._functionalCreateSystems[i];
      query.entities.push(entity);
    }
  }

  /**
   * resolve the given entity with the static systems.  if valid, will be added
   * if it doesnt already have the entity or removed if invalid
   * @param resolving the entities to resolve
   */
  resolveEntities(resolving: Bag<SmartResolve>): void {
    for (let i = resolving.length; i--; ) {
      const maybeData = resolving.get(i);
      if (!isSome(maybeData)) continue;
      const [entity, ignored] = maybeData.value;
      for (let i = this._staticSystems.length; i--; ) {
        const system = this._staticSystems[i];
        if (ignored[system.id]) continue;
        if (system.query.validate(entity)) {
          system.addEntity(entity);
        } else {
          // attempt to remove if we ever had it before
          system.removeEntity(entity);
        }
      }

      for (let i = this._reactiveSystems.length; i--; ) {
        const system = this._reactiveSystems[i];
        if (ignored[system.id]) continue;
        if (system.query.validate(entity)) {
          system.addEntity(entity);
        }
      }

      for (let i = this._functionalAddSystems.length; i--; ) {
        const { query } = this._functionalAddSystems[i];
        query.entities.push(entity);
      }
    }
  }

  /**
   * delete the given entity from all registered systems
   * @param entity the deleted entity
   */
  deleteEntity(entity: Entity): void {
    for (let i = this._staticSystems.length; i--; ) {
      this._staticSystems[i].deleteEntity(entity);
    }
    // due to the way that we keep reactive systems sparse, we
    // must validate beforehand. this allows reactive systems
    // to receive deletion notifications and do any special
    // cleanup if they alter their internal state based on prior
    // processed entities
    for (let i = this._reactiveSystems.length; i--; ) {
      const system = this._reactiveSystems[i];
      system.query.validate(entity) && system.deleteEntity(entity);
    }
    for (let i = this._functionalDeleteSystems.length; i--; ) {
      const { query, func } = this._functionalDeleteSystems[i];
      query.entities.push(entity);
      func({
        delta: this._ecsInstance.delta,
        ecs: this._ecsInstance,
        query,
      });
      query.clear();
    }
  }

  /**
   * notify the registered reactive systems that any entities with the
   * supplied components should be added for processing
   * @param updated the arrays of components by owner requiring updates
   */
  update(updated: Bag<Bag<SmartUpdate>>): void {
    const systems = this.systems;
    for (let i = systems.length; i--; ) {
      const system = systems[i];
      for (let owner = updated.length; owner--; ) {
        const maybeData = updated.get(owner);
        if (!isSome(maybeData)) continue;
        const data = maybeData.value;
        // IF any of the components added are valid,
        const maybeValid = data.some((item) => {
          if (isSome(item)) {
            const [component, ignored] = item.value;
            return (
              !ignored[system.id] && system.query.isValidComponent(component)
            );
          }
          return false;
        });
        // AND we're not an invalid entity
        if (maybeValid && system.query.isValidById(owner)) {
          // THEN add this entity
          if (system.isReactive) system.addByUpdateById(owner);
          else {
            // static system
            system.updateById(owner, data);
          }
        }
      }
    }
    // get all All populated entity entries
    const entities = updated.populated().reduce<Entity[]>((entities, id) => {
      const maybeEntity = this._ecsInstance.getEntity(id);
      return isSome(maybeEntity)
        ? ArrayUtils.addItem(entities, maybeEntity.value)
        : entities;
    }, []);
    // then notify functional update systems to run against the updates
    for (let i = this._functionalUpdateSystems.length; i--; ) {
      const { query } = this._functionalUpdateSystems[i];
      ArrayUtils.add(query.entities, entities);
    }
  }

  /**
   * notify the registered reactive systems that these entities
   * should be added for processing
   * @param entity the entity to update
   */
  updateEntity(entity: Entity): void {
    const systems = this.systems;
    for (let i = systems.length; i--; ) {
      const system = systems[i];
      if (system.query.validate(entity)) {
        system.isReactive && system.addByUpdate(entity);
        !system.isReactive && system.update(entity);
      }
    }

    // notify functional update systems to run against the entity
    for (let i = this._functionalUpdateSystems.length; i--; ) {
      const { query } = this._functionalUpdateSystems[i];
      query.entities.push(entity);
    }
  }

  reset(): void {
    const systems = this.systems;
    for (let i = systems.length; i--; ) {
      this.systems[i].resetSystem();
    }
  }

  /**
   * clean up all registred systems
   */
  cleanUp(): void {
    this.systems.forEach((system) => {
      system.cleanSystem();
    });
    this._staticSystems = [];
    this._reactiveSystems = [];
    this._systemTypes = new Map();
    this._systems = undefined;
    this._functionalSystems.length = 0;
    this._functionalAddSystems.length = 0;
    this._functionalCreateSystems.length = 0;
    this._functionalDeleteSystems.length = 0;
    this._functionalUpdateSystems.length = 0;
    this._nextId = 0;
  }

  /**
   * create a functional system that runs every frame
   */
  withSystem<
    Needed extends ComponentTuple = [...ComponentTuple],
    Optional extends ComponentOptionTuple = [...ComponentOptionTuple],
    Unwanted extends ComponentTuple = [...ComponentTuple],
  >(
    data: [
      needed: [...Needed],
      optional?: [...Optional],
      unwanted?: [...Unwanted],
    ],
    queryFunc: QueryFunc<Needed, Optional, Unwanted>,
  ): void {
    (
      this._functionalSystems as unknown as FuncQuerySysEntry<
        Needed,
        Optional,
        Unwanted
      >[]
    ).push({
      func: queryFunc,
      query: new FuncQuery<Needed, Optional, Unwanted>(
        this._ecsInstance,
        data[0],
        data?.[1],
        data?.[2],
        false,
      ),
    });
  }

  /**
   * create a functional system that runs when an entity has one
   * or more components added/removed that then cause it to
   * match this system
   */
  withAddSystem<
    Needed extends ComponentTuple,
    Optional extends ComponentOptionTuple = [],
    Unwanted extends ComponentTuple = [],
  >(
    data: [
      needed: [...Needed],
      optional?: [...Optional],
      unwanted?: [...Unwanted],
    ],
    queryFunc: QueryFunc<Needed, Optional, Unwanted>,
  ): void {
    (
      this._functionalAddSystems as unknown as FuncQuerySysEntry<
        Needed,
        Optional,
        Unwanted
      >[]
    ).push({
      func: queryFunc,
      query: new FuncQuery<Needed, Optional, Unwanted>(
        this._ecsInstance,
        data[0],
        data?.[1],
        data?.[2],
        false,
      ),
    });
  }

  /**
   * create a functional system that runs when an entity
   * is created that matches this system
   */
  withCreateSystem<
    Needed extends ComponentTuple,
    Optional extends ComponentOptionTuple = [],
    Unwanted extends ComponentTuple = [],
  >(
    data: [
      needed: [...Needed],
      optional?: [...Optional],
      unwanted?: [...Unwanted],
    ],
    queryFunc: QueryFunc<Needed, Optional, Unwanted>,
  ): void {
    (
      this._functionalCreateSystems as unknown as FuncQuerySysEntry<
        Needed,
        Optional,
        Unwanted
      >[]
    ).push({
      func: queryFunc,
      query: new FuncQuery<Needed, Optional, Unwanted>(
        this._ecsInstance,
        data[0],
        data?.[1],
        data?.[2],
        false,
      ),
    });
  }

  /**
   * create a functional system that runs when an entity
   * is deleted that matches this system
   */
  withDeleteSystem<
    Needed extends ComponentTuple,
    Optional extends ComponentOptionTuple = [],
    Unwanted extends ComponentTuple = [],
  >(
    data: [
      needed: [...Needed],
      optional?: [...Optional],
      unwanted?: [...Unwanted],
    ],
    queryFunc: QueryFunc<Needed, Optional, Unwanted>,
  ): void {
    (
      this._functionalDeleteSystems as unknown as FuncQuerySysEntry<
        Needed,
        Optional,
        Unwanted
      >[]
    ).push({
      func: queryFunc,
      query: new FuncQuery<Needed, Optional, Unwanted>(
        this._ecsInstance,
        data[0],
        data?.[1],
        data?.[2],
        false,
      ),
    });
  }

  /**
   * create a functional system that runs when an entity
   * is explicity updated or has a component updated
   * that matches this system
   */
  withUpdateSystem<
    Needed extends ComponentTuple,
    Optional extends ComponentOptionTuple = [],
    Unwanted extends ComponentTuple = [],
  >(
    data: [
      needed: [...Needed],
      optional?: [...Optional],
      unwanted?: [...Unwanted],
    ],
    func: QueryFunc<Needed, Optional, Unwanted>,
  ): void {
    (
      this._functionalUpdateSystems as unknown as FuncQuerySysEntry<
        Needed,
        Optional,
        Unwanted
      >[]
    ).push({
      func,
      query: new FuncQuery<Needed, Optional, Unwanted>(
        this._ecsInstance,
        data[0],
        data?.[1],
        data?.[2],
        false,
      ),
    });
  }

  runQuerySystems(delta: number): void {
    this._functionalSystems.forEach(({ func, query }) => {
      func({
        query,
        ecs: this._ecsInstance,
        delta,
      });
    });
    this._functionalAddSystems.forEach(({ func, query }) => {
      func({
        query,
        ecs: this._ecsInstance,
        delta,
      });
      query.clear();
    });
    this._functionalUpdateSystems.forEach(({ func, query }) => {
      func({
        query,
        ecs: this._ecsInstance,
        delta,
      });
      query.clear();
    });
    this._functionalCreateSystems.forEach(({ func, query }) => {
      func({
        query,
        ecs: this._ecsInstance,
        delta,
      });
      query.clear();
    });
  }
}
