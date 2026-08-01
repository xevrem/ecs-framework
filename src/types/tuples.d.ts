import { None, Option, Some } from 'onsreo';
import { Component } from '../Component';
import { Entity } from '../Entity';
import {
  ComponentOptionTypes,
  ComponentTypes,
  ConstructorType,
  InstanceOf,
} from '../types';

export declare type ComponentTuple = [...ComponentTypes];
export declare type ComponentOptionTuple = [...ComponentOptionTypes];

export declare type OrderedComponentTuple<T extends ComponentTuple> = {
  [P in keyof T]: InstanceType<T[P]>;
};

export declare type OrderedComponentOptionTuple<
  T extends ComponentOptionTuple,
> = {
  [P in keyof T]: T[P] extends Option<infer O>
    ? ConstructorType<O> extends never
      ? never
      : Option<ConstructorType<O>>
    : T[P];
};

export declare type OrderedComponentSomeTuple<T extends ComponentOptionTuple> =
  {
    [P in keyof T]: T[P] extends Option<infer O>
      ? ConstructorType<O> extends never
        ? never
        : Some<ConstructorType<O>>
      : ConstructorType<T[P]> extends never
        ? never
        : Option<ConstructorType<T[P]>>;
  };

export declare type OrderedComponentNoneTuple<T extends ComponentOptionTuple> =
  {
    [P in keyof T]: T[P] extends Option<unknown>
      ? None
      : InstanceOf<Option<T[P]>>;
  };

export declare type JoinedResult<
  T extends ComponentTuple,
  V extends ComponentOptionTuple = [],
> = [
  components: [...OrderedComponentTuple<T>, ...OrderedComponentOptionTuple<V>],
  entity: Entity,
];

export declare type JoinedData<
  T extends ComponentTuple,
  V extends ComponentOptionTuple = [],
> = [...OrderedComponentTuple<T>, ...OrderedComponentOptionTuple<V>];
export declare type JoinedQuery<
  T extends ComponentTuple,
  V extends ComponentOptionTuple = [],
> = [components: JoinedData<T, V>, entity: Entity];

export declare type SmartUpdate = [component: Component, systems: boolean[]];
export declare type SmartResolve = [entity: Entity, systems: boolean[]];
