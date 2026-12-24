import { Optionalish } from 'onsreo';
import { Component } from '../Component';

export declare type ComponentType = typeof Component;
export declare type ComponentTypes = ComponentType[];

export declare type ComponentOptionType = Optionalish<typeof Component>;
export declare type ComponentOptionTypes = ComponentOptionType[];

export declare type ConstructorType<T> = T extends abstract new (
  ...args: infer _
) => infer R
  ? R
  : never;
