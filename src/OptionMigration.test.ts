import { describe, expect, it } from '@rstest/core';
import {
  type None,
  none,
  type Optional,
  type Optionalish,
  type Some,
  some,
} from 'onsreo';
import { Component } from './Component';
import type { EcsInstance } from './EcsInstance';
import type { Entity } from './Entity';
import type { EntitySystemArgs, SystemRegistrationArgs } from './EntitySystem';
import type { QueryFunc } from './FuncQuery';
import { proxify } from './Proxify';
import type { SystemManager, SystemToRegister } from './SystemManager';
import type {
  ComponentOptionTuple,
  ComponentOptionType,
  JoinedData,
  JoinedQuery,
  JoinedResult,
  OrderedComponentNoneTuple,
  OrderedComponentOptionTuple,
  OrderedComponentSomeTuple,
} from './types';
import type { SystemRegistrationArgs as DeclaredSystemRegistrationArgs } from './types/system';

class Foo extends Component {
  foo = 1;
}
class Bar extends Component {
  bar = 2;
}

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;
type Cases = [
  Expect<Equal<ComponentOptionType, Optionalish<typeof Component>>>,
  Expect<Equal<OrderedComponentOptionTuple<[typeof Bar]>, [Optional<Bar>]>>,
  Expect<Equal<OrderedComponentSomeTuple<[typeof Bar]>, [Some<Bar>]>>,
  Expect<Equal<OrderedComponentNoneTuple<[typeof Bar]>, [None]>>,
  Expect<Equal<JoinedData<[typeof Foo], [typeof Bar]>, [Foo, Optional<Bar>]>>,
  Expect<
    Equal<
      JoinedResult<[typeof Foo], [typeof Bar]>,
      [[Foo, Optional<Bar>], Entity]
    >
  >,
  Expect<
    Equal<
      JoinedQuery<[typeof Foo], [typeof Bar]>,
      [[Foo, Optional<Bar>], Entity]
    >
  >,
  Expect<Equal<SystemRegistrationArgs['reactive'], Optionalish<boolean>>>,
  Expect<Equal<SystemRegistrationArgs['priority'], Optionalish<number>>>,
  Expect<
    Equal<DeclaredSystemRegistrationArgs['reactive'], Optionalish<boolean>>
  >,
  Expect<
    Equal<DeclaredSystemRegistrationArgs['priority'], Optionalish<number>>
  >,
];

declare const System: SystemToRegister;

function checkTypes(
  cases: Cases,
  ecs: EcsInstance,
  systemManager: SystemManager,
): void {
  void cases;
  const selectors: ComponentOptionTuple = [Foo, Bar];
  const args = {
    id: 1,
    ecsInstance: ecs,
    needed: [Foo],
    optional: [Bar],
    reactive: false,
    priority: 0,
  } satisfies EntitySystemArgs<object, [typeof Foo], [typeof Bar]>;
  ecs.registerSystem(System, { reactive: false, priority: 0 });
  systemManager.registerSystem(System, {});
  const queryFunc: QueryFunc<[typeof Foo], [typeof Bar]> = () => undefined;
  ecs.withSystem<[typeof Foo], [typeof Bar]>([[Foo], [Bar]], queryFunc);
  ecs.withAddSystem<[typeof Foo], [typeof Bar]>([[Foo], [Bar]], queryFunc);
  ecs.withCreateSystem<[typeof Foo], [typeof Bar]>([[Foo], [Bar]], queryFunc);
  ecs.withDeleteSystem<[typeof Foo], [typeof Bar]>([[Foo], [Bar]], queryFunc);
  ecs.withUpdateSystem<[typeof Foo], [typeof Bar]>([[Foo], [Bar]], queryFunc);
  const rawSource = { value: 1 };
  proxify(rawSource, ecs, [], rawSource);
  proxify(rawSource, ecs);
  const joined: JoinedData<[typeof Foo], [typeof Bar]> = [
    new Foo(),
    some(new Bar()),
  ];
  const absentJoin: JoinedData<[typeof Foo], [typeof Bar]> = [
    new Foo(),
    none(),
  ];
  // @ts-expect-error
  const wrappedSelector: ComponentOptionType = some(Foo);
  const wrappedOptions: SystemRegistrationArgs = {
    // @ts-expect-error
    reactive: some(false),
  };
  const rawOptionalResult: JoinedData<[], [typeof Bar]> = [
    // @ts-expect-error
    new Bar(),
  ];
  const wrappedNeededResult: JoinedData<[typeof Foo], []> = [
    // @ts-expect-error
    some(new Foo()),
  ];
  // @ts-expect-error
  proxify(rawSource, ecs, [], some(rawSource));
  void [
    selectors,
    args,
    joined,
    absentJoin,
    wrappedSelector,
    wrappedOptions,
    rawOptionalResult,
    wrappedNeededResult,
  ];
}
void checkTypes;

describe('Optional type migration', () => {
  it('proxify accepts an omitted source', () => {
    let updates = 0;
    const ecs = {
      update: () => {
        updates += 1;
      },
    } as unknown as EcsInstance;
    const value = proxify({ count: 0 }, ecs);
    value.count = 1;
    expect(updates).toEqual(1);
    expect(value.count).toEqual(1);
  });
});
