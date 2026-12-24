import { Optionalish } from 'onsreo';

export declare type AnySystemType<Props extends object = object> =
  typeof EntitySystem<Props>;

export declare type AnySystem<Props extends object = object> =
  EntitySystem<Props>;

export declare type SystemRegistrationArgs<Props = object> = {
  reactive?: Optionalish<boolean>;
  priority?: Optionalish<number>;
} & {
  [Key in keyof Props]: Props[Key];
};

export declare type SystemToRegister<
  Props extends object = object,
  Needed extends ComponentTuple = [],
  Optional extends ComponentOptionTuple = [],
  Unwanted extends ComponentTuple = [],
  Mutated extends ComponentTuple = [],
> = new (
  // args: SystemRegistrationArgs<Props>,
  props: EntitySystemArgs<Props, Needed, Optional, Unwanted, Mutated>,
) => AnySystem<Props>;
