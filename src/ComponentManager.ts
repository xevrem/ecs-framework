import {
  isNone,
  isOptional,
  isSome,
  isSomeish,
  none,
  type Optional,
  type Optionalish,
  optional,
  some,
} from 'onsreo';
import { Bag } from './Bag';
import type { Component } from './Component';
import type { EcsInstance } from './EcsInstance';
import type { Entity } from './Entity';
import { proxify } from './Proxify';

export class ComponentManager {
  private _ecsInstance: EcsInstance;
  private _components: Bag<Bag<Component>>;
  private _nextTypeId: number;
  private _componentTypes: Map<string, typeof Component>;
  // identity-keyed set so teardown resets every registered class even when class names collide
  private _registeredConstructors: Set<typeof Component>;

  constructor(ecsInstance: EcsInstance) {
    this._ecsInstance = ecsInstance;
    this._components = new Bag<Bag<Component>>();
    this._nextTypeId = 0;
    this._componentTypes = new Map();
    this._registeredConstructors = new Set();
  }

  get allTypes(): Map<string, typeof Component> {
    return this._componentTypes;
  }

  /**
   * registers the given component class
   * @param component the component class to register
   */
  registerComponent<C extends typeof Component>(component: C): void {
    if (component.type < 0) {
      component.type = this._nextTypeId++;
      this._componentTypes.set(component.name, component);
    } else if (!this._componentTypes.has(component.name)) {
      this._componentTypes.set(component.name, component);
    }
    this._registeredConstructors.add(component);
    if (!this._components.has(component.type)) {
      this._components.set(component.type, new Bag<Component>());
    }
  }

  /**
   * the current bag of component bags
   */
  get components(): Bag<Bag<Component>> {
    return this._components;
  }

  /**
   * WARNING this is a debug only function
   * gets all the components of a given entity
   * @param entity entity for which to retrieve components
   * @returns a record with component entries by type name
   */
  getAllEntityComponents(entity: Entity): Record<string, Component> {
    const allComponents: Record<string, Component> = {};
    this._components.forEach((components) => {
      if (isNone(components)) return;
      const component = components.value.get(entity.id);
      if (isNone(component)) return;
      allComponents[component.constructor.name] = component.value;
    });
    return allComponents;
  }

  /**
   * WARNING this is a debug only function
   * gets all the components of a given entity
   * @param id id of entity for which to retrieve components
   * @returns a record with component entries by type name
   */
  getAllEntityComponentsById(id: number): Optional<Record<string, Component>> {
    const entity = this._ecsInstance.getEntity(id);
    if (isNone(entity)) return none();
    return some(this.getAllEntityComponents(entity.value));
  }

  /**
   * WARNING this is a debug function
   * returns a component type by its type name
   * @param name the class name string of the component type desired
   * @returns that component type
   */
  getComponentTypeByTypeName<C extends typeof Component>(
    name: string,
  ): Optional<C> {
    return optional(this._componentTypes.get(name)) as Optional<C>;
  }

  /**
   * gets all components of the given type
   * @param component component type to retrieve
   * @returns a bag of components of the type specified
   */
  getComponentsByType<C extends typeof Component>(
    component: C,
  ): Optional<Bag<InstanceType<C>>> {
    const comps = this._components.get(component.type);
    return isSome(comps) ? (comps as Optional<Bag<InstanceType<C>>>) : none();
  }

  /**
   * get the component for the specified entity of the specified component class
   * @param entity the owning eneity
   * @param component the class of component to retrieve
   * @returns the component for the entity or `undefined` if it doesnt exist
   */
  getComponent<C extends typeof Component>(
    entity: Entity,
    component: Optionalish<C> | Optional<C>,
  ): Optional<InstanceType<C>> {
    if (isOptional(component)) {
      if (isSome(component)) {
        const maybeComp = this._components.get(component.value.type);
        if (isSome(maybeComp)) {
          return maybeComp.value.get(entity.id);
        } else {
          return none();
        }
      } else {
        return none();
      }
    } else if (isSomeish(component)) {
      const maybeComp = this._components.get(component.type);
      if (isSome(maybeComp)) {
        return maybeComp.value.get(entity.id);
      } else {
        return none();
      }
    } else {
      return none();
    }
  }

  /**
   * get the component for the specified entity id of the specified component class
   * @param id the id of the owning entity
   * @param component the class of component to retrieve
   * @returns the component for the entity or `undefined` if it doesnt exist
   */
  getComponentById<C extends typeof Component>(
    id: number,
    component: C,
  ): Optional<InstanceType<C>> {
    const comps = this._components.get(component.type);
    if (!isSome(comps)) return none();
    const result = comps.value.get(id);
    return isSome(result) ? (result as Optional<InstanceType<C>>) : none();
  }

  getComponentOfTypeId<C extends typeof Component>(
    entity: Entity,
    typeId: number,
  ): Optional<InstanceType<C>> {
    const comp = this._components.get(typeId);
    return isSome(comp) ? comp.value.get(entity.id) : none();
  }

  getComponentByIdOfTypeId<C extends typeof Component>(
    id: number,
    typeId: number,
  ): Optional<InstanceType<C>> {
    const comp = this._components.get(typeId);
    return isSome(comp) ? comp.value.get(id) : none();
  }

  /**
   * adds the given component to the entity
   * @param entity - the entity to add the component to
   * @param component - the component instance to add to the entity
   * @param auto - whether to enable auto-update for this component [default: false]
   */
  addComponent<C extends Component>(
    entity: Entity,
    component: C,
    auto: boolean = false,
  ): void {
    this.addComponentById(entity.id, component, auto);
  }

  /**
   * adds the given component to the entity with the given id
   * @param id - the id of the entity to which to add the component
   * @param component - the component instance to add to the entity
   * @param auto - whether to enable auto-update for this component [default: false]
   */
  addComponentById<C extends Component>(
    id: number,
    component: C,
    auto: boolean = false,
  ): void {
    component.owner = id;
    const maybeComponents = this._components.get(component.type);
    if (isNone(maybeComponents)) return;
    if (auto) {
      maybeComponents.value.set(
        id,
        proxify(component, this._ecsInstance, ['type', 'owner']),
      );
    } else {
      maybeComponents.value.set(id, component);
    }
  }

  /**
   * @param id - the id of the entity to which to add the component
   * @param components - the components to add to the entity
   * @param auto - whether to enable auto-update for these components [default: false]
   */
  addComponentsById<C extends Component>(
    id: number,
    components: C[],
    auto: boolean = false,
  ): void {
    for (let i = components.length; i--; ) {
      this.addComponentById(id, components[i], auto);
    }
  }

  /**
   * remove all components for the given entity
   * @param entity the entity from which to remove components
   */
  removeAllComponents(entity: Entity): void {
    for (let i = 0; i < this._components.length; i++) {
      const maybeComponents = this._components.get(i);
      if (isSome(maybeComponents)) {
        maybeComponents.value.set(entity.id, undefined);
      }
    }
  }
  /**
   * remove the specific component instance from its owner
   * @param component the component instance to remove
   */
  removeComponent<C extends Component>(component: C): void {
    const maybeComponents = this._components.get(component.type);
    if (isSome(maybeComponents)) {
      maybeComponents.value.set(component.owner, undefined);
    }
  }

  removeComponents<C extends Component>(components: C[]): void {
    for (const component of components) {
      this.removeComponent(component);
    }
  }

  /**
   * remove the specific component instance from its owner
   * @param component the component instance to remove
   */
  removeComponentType<C extends typeof Component>(
    entity: Entity,
    component: C,
  ): void {
    const maybeComponents = this._components.get(component.type);
    if (isSome(maybeComponents)) {
      maybeComponents.value.set(entity.id, undefined);
    }
  }

  removeComponentTypeById<C extends typeof Component>(
    id: number,
    component: C,
  ): void {
    const maybeComponents = this._components.get(component.type);
    if (isSome(maybeComponents)) {
      maybeComponents.value.set(id, undefined);
    }
  }

  /**
   * handles the deletion of entities
   * @param entity the deleted entity
   */
  deleteEntity(entity: Entity): void {
    this.removeAllComponents(entity);
  }

  /**
   * does the given entity have a component of the specified typeId
   * @param entity the entity to check
   * @param typeId the component type to check
   * @returns `true` if the entity has that component, otherwise `false`
   */
  hasComponentOfTypeId(entity: Entity, typeId: number): boolean {
    if (typeId < this._components.capacity) {
      const maybeComponents = this._components.get(typeId);
      return isSome(maybeComponents) && maybeComponents.value.has(entity.id);
    }
    return false;
  }

  /**
   * does the given entity have a component of the specified type
   * @param entity the entity to check
   * @param type the component type to check
   * @returns `true` if the entity has that component, otherwise `false`
   */
  hasComponent<C extends typeof Component>(
    entity: Entity,
    componentType: C,
  ): boolean {
    return this.hasComponentOfTypeId(entity, componentType.type);
  }

  /**
   * checks if the entity with he given id has a component of the specified typeId
   * @param id the id of the entity to check
   * @param typeId the type field of the component to check
   * @returns `true` if the entity has the component otherwise `false`
   */
  hasComponentByIdOfTypeId(id: number, typeId: number): boolean {
    const maybeComponents = this._components.get(typeId);
    return isSome(maybeComponents) && maybeComponents.value.has(id);
  }

  /**
   * checks if the entity with he given id has a component of the specified type
   * @param id the id of the entity to check
   * @param type the type field of the component to check
   * @returns `true` if the entity has the component otherwise `false`
   */
  hasComponentById<C extends typeof Component>(
    id: number,
    componentType: C,
  ): boolean {
    return this.hasComponentByIdOfTypeId(id, componentType.type);
  }

  /**
   * checks if the tagged entity has a component of the specified entity type
   * @param tag the tagged entity to check
   * @param typeId the type field of the component to check
   * @returns `true` if the entity has the component otherwise `false`
   */
  hasComponentByTagOfTypeId(tag: string, typeId: number): boolean {
    const entity = this._ecsInstance.getEntityByTag(tag);
    if (isNone(entity)) return false;
    return this.hasComponentOfTypeId(entity.value, typeId);
    // const maybeComponents = this._components.get(typeId);
    // return (
    //   isSome(maybeComponents) && maybeComponents.value.has(entity.value.id)
    // );
  }

  /**
   * checks if the tagged entity has a component of the specified entity type
   * @param tag the tagged entity to check
   * @param component the componen type to check
   * @returns `true` if the entity has the component otherwise `false`
   */
  hasComponentByTag<C extends typeof Component>(
    tag: string,
    component: C,
  ): boolean {
    return this.hasComponentByTagOfTypeId(tag, component.type);
  }

  reset(): void {
    for (let i = 0; i < this._components.length; i++) {
      const components = this._components.get(i);
      if (isSome(components)) {
        components.value.clear();
      }
    }
  }

  /**
   * clean up all the managed components
   */
  cleanUp(): void {
    for (let i = 0; i < this._components.length; i++) {
      const maybeComponents = this._components.get(i);
      if (isSome(maybeComponents)) {
        maybeComponents.value.clear();
      }
    }
    this._components.clear();
    // reset the types
    this._registeredConstructors.forEach((componentType) => {
      componentType.type = -1;
    });
    this._registeredConstructors.clear();
    this._componentTypes.clear();
    this._nextTypeId = 0;
  }
}
