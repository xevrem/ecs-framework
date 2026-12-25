import { isSome, none, type Optional, type Some } from 'onsreo';
import type { Component } from './Component';
import type { EcsInstance } from './EcsInstance';
import type { Entity } from './Entity';

/**
 * @deprecated
 */
export class ComponentMapper<T extends Component> {
  private _type: number;
  private _component: new () => T;
  private _ecsInstance: EcsInstance;

  constructor(component: new () => T, ecsInstance: EcsInstance) {
    this._type = new component().type;
    this._component = component;
    this._ecsInstance = ecsInstance;
  }

  /**
   * get the component from the specified entity
   * @param entity the entity to get the component for
   * @returns `some(component)` if found, otherwise `none()`
   */
  get(entity: Entity): Optional<T> {
    const found = this._ecsInstance.componentManager.getComponentOfTypeId(
      entity,
      this._type,
    );
    return isSome(found) && found.value instanceof this._component
      ? (found as Some<T>)
      : none();
  }

  /**
   * get the component from the entity with the specified id
   * @param id the id of the entity to get the component for
   * @returns `some(component)` if found, otherwise `none()`
   */
  getById(id: number): Optional<T> {
    const found = this._ecsInstance.componentManager.getComponentByIdOfTypeId(
      id,
      this._type,
    );
    return isSome(found) && found.value instanceof this._component
      ? (found as Some<T>)
      : none();
  }

  /**
   * get the component from the specified entity
   * @param component class of component to retrieve
   * @param entity the entity to get the component for
   * @param ecsInstance the instance from which to retrieve the component
   * @returns `some(component)` if found, otherwise `none()`
   */
  static get<T extends typeof Component>(
    component: T,
    entity: Entity,
    ecsInstance: EcsInstance,
  ): Optional<InstanceType<T>> {
    const found = ecsInstance.componentManager.getComponentOfTypeId<T>(
      entity,
      component.type,
    );
    return isSome(found) && found.value instanceof component ? found : none();
  }
}
