import type { Component } from './Component';
import type { AnySystem, EntitySystem } from './EntitySystem';

export class Scheduler {
  private _systems: EntitySystem[] = [];

  /**
   * currently scheduled systems
   */
  get systems(): EntitySystem[] {
    return this._systems;
  }

  /**
   * set the scheduled systems
   */
  set systems(value: EntitySystem[]) {
    this._systems = value;
  }

  /**
   * clean up systems
   */
  cleanUp(): void {
    this._systems = [];
  }

  /**
   * sort the systems by priority
   */
  sortSystems(): void {
    this._systems.sort(
      (a: EntitySystem, b: EntitySystem) => b.priority - a.priority,
    );
  }

  determineDependants(system: AnySystem) {
    // system.needed.forEach((_component: Component) => {});
  }

  determineDependencies(_system: AnySystem) {
    //
  }

  planSystems(): void {
    //
  }

  /**
   * run the systems in order of priority
   */
  runSystems(): void {
    const systems = this._systems;
    for (let i = systems.length; i--; ) {
      const system = systems[i];
      if (system.active) {
        system.processAll();
        if (system.isReactive) system.entities.clear();
      }
    }
  }
}
