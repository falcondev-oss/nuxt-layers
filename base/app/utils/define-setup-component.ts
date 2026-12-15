/* eslint-disable ts/no-empty-object-type, ts/no-unsafe-return, ts/no-unsafe-argument */
import type { AllUnionFields, Simplify } from 'type-fest'
import type {
  Attrs,
  ComponentOptionsMixin,
  CreateComponentPublicInstanceWithMixins,
  EmitsToProps,
  ObjectEmitsOptions,
  PublicProps,
  RenderFunction,
  SetupContext,
  SlotsType,
} from 'vue'
import { defineComponent } from 'vue'

declare module 'vue' {
  interface ComponentCustomProps {
    // `v-slots` is what `@vue/babel-plugin-jsx` turns into slot children, so the name has
    // to be spelled that way to reach the runtime at all.
    //
    // Makes `v-slots` an accepted prop name on every component. `Slots` would reject it for
    // any component whose slots are declared as an interface without an index signature
    // (most of @nuxt/ui), so it has to be permissive here.
    //
    // `unknown` rather than `Record<string, any>`: this intersects with the typed `v-slots`
    // that `defineSetupComponent` puts in `PublicProps`, and an index signature there accepts
    // any key. `unknown` intersects away, so a raw `v-slots={{ ... }}` on a component built
    // here is checked against its own slots. Other components need the `vSlots()` helper.
    'v-slots'?: unknown
  }
}

interface ComponentTypes {
  props?: Record<string, any>
  emits?: ObjectEmitsOptions
  slots?: Record<string, any>
  /**
   * Prop names to register when they are deliberately fewer than `keyof props`; the rest
   * arrive as `attrs`.
   */
  propKeys?: string
  /**
   * What `ctx.expose()` publishes, so parents holding a template ref see it.
   *
   * `expose()` alone only works at runtime; without this the instance type has no trace
   * of it and `ref.value.selectDate()` is a type error at every call site.
   */
  expose?: Record<string, any>
}

/**
 * Reads field `K` from the declared types `T`, defaulting to `{}` when the field
 * is omitted. Omitting e.g. `emits` leaves `'emits'` out of `keyof T`, so the
 * declaration can drop empty `emits: {}` / `slots: {}` entries entirely instead of
 * resolving them to `undefined` and poisoning downstream inference.
 */
type Field<T extends ComponentTypes, K extends keyof ComponentTypes> = K extends keyof T
  ? NonNullable<T[K]>
  : {}

/**
 * Every key of `T`, flattened across union members. `never` when `T` has no keys,
 * which makes `readonly Keys<T>[]` accept only `[]`.
 */
type Keys<T> = [keyof T] extends [never] ? never : Extract<keyof AllUnionFields<T>, string>

/** The runtime prop names: `propKeys` when declared, the keys of `props` otherwise. */
type PropKeys<T extends ComponentTypes> = 'propKeys' extends keyof T
  ? Extract<NonNullable<T['propKeys']>, string>
  : Keys<Field<T, 'props'>>

/** `true` only for `boolean` itself; `any`, `true`, `false` or `boolean | string` are not cast. */
type IsBoolean<V> = 0 extends 1 & V
  ? false
  : [V] extends [boolean]
    ? [boolean] extends [V]
      ? true
      : false
    : false

/** Props not registered in `propKeys` arrive through `attrs` with Vue's `unknown` index signature. */
type AttrProps<T extends ComponentTypes> = Simplify<Omit<Field<T, 'props'>, PropKeys<T>> & Attrs>

type EmitKeys<T extends ComponentTypes> = Keys<Field<T, 'emits'>>

/** The shape no array satisfies; generic so the alias head names the missing keys. */
type MissingEntries<K extends string> = { readonly [P in K]: true }

/**
 * `unknown` when `Given` covers every key in `All`, otherwise an object that no array
 * satisfies. Intersected onto the `props`/`emits` parameter it turns a forgotten key
 * into an error that names the key.
 *
 * Deliberately *not* `UnionToTuple`: that fixes an order which TypeScript derives from
 * union member order, an implementation detail that shifts when unrelated declarations
 * move. A component would compile today and demand a reshuffled array tomorrow.
 */
export type Exhaustive<All extends string, Given extends readonly string[]> = [
  Exclude<All, Given[number]>,
] extends [never]
  ? unknown
  : MissingEntries<Exclude<All, Given[number]>>

/**
 * Vue's own `emit` type (`SetupContext<E>['emit']`) for declared emits, but an empty
 * emits declaration produces an *uncallable* `emit` (`event: never`) rather than Vue's
 * permissive `(event: string, ...args: any[])` fallback. So when `emits` is omitted,
 * `emit('click')` is a type error instead of silently allowed.
 */
type StrictEmitFn<E extends ObjectEmitsOptions> = [keyof E] extends [never]
  ? (event: never, ...args: never) => void
  : SetupContext<E>['emit']

/** Runtime config for a component, derived from its declared types `T`. */
interface SetupConfig<T extends ComponentTypes> {
  /**
   * The component's name, as Vue Devtools and warning traces show it.
   *
   * Without it every component built here reports as `<Setup>`, because the setup
   * function it is derived from is anonymous.
   */
  name?: string
  /** Vue's `inheritAttrs`. Set to `false` to place `ctx.attrs` yourself. */
  inheritAttrs?: boolean
  setup: (
    props: Field<T, 'props'> & EmitsToProps<Field<T, 'emits'>>,
    ctx: Omit<
      SetupContext<Field<T, 'emits'>, SlotsType<Partial<Field<T, 'slots'>>>>,
      'emit' | 'attrs'
    > & {
      emit: StrictEmitFn<Field<T, 'emits'>>
      attrs: AttrProps<T>
    },
  ) => RenderFunction | Promise<RenderFunction>
}

// Brand applied by `options()` and required by `defineSetupComponent`, so the config
// must go through `options()` (where props/emits are validated against `T`) rather than
// be returned as a raw object literal. The key is a readable string so bypassing it
// reports `Property '"use the options() helper"' is missing`.
type Ok = { readonly ok: true }
type OptionsBrand = { readonly ['use the options() helper']: Ok }
type ViaOptions<T extends ComponentTypes, B extends readonly string[]> = SetupConfig<T> & {
  props: readonly PropKeys<T>[]
  emits: readonly EmitKeys<T>[]
} & { readonly ['use the options() helper']: BooleanCheck<T, B> }

// `defineSetupComponent`'s callback must return an `options()` result. This shape is
// intentionally independent of `T`: `options()` already validated everything and typed
// `setup`, so referencing `T` here again would only re-collapse `T` inference (and yield
// a confusing error) if `options()` is bypassed.
type LooseSetupConfig = {
  props: readonly string[]
  emits: readonly string[]
  name?: string
  inheritAttrs?: boolean
  booleanProps?: readonly string[]
  setup: (...args: any) => any
} & OptionsBrand

type MissingFromBooleanProps<K> = { readonly 'add to booleanProps': K }
type NotBoolean<K> = { readonly 'remove from booleanProps, the prop is not boolean': K }

/**
 * `IfBoolean` when `V` is `true` or `false` (or a union of them), `Otherwise` for the rest.
 *
 * Meant for a `V` that mentions a type parameter. The conditional stays deferred there, and
 * TypeScript relates a deferred *source* conditional to its target by instantiating it with the
 * constraint of the check type. So `T` (no constraint) reads as `Otherwise`, `M extends boolean`
 * as `IfBoolean`, with no per-component help.
 *
 * `infer U extends {}` is load-bearing: a plain `V extends boolean` resolves to the union of both
 * branches for an unconstrained `T`.
 */
type ByConstraint<V, IfBoolean, Otherwise> = V extends infer U extends {}
  ? U extends boolean
    ? IfBoolean
    : Otherwise
  : Otherwise

/** The declared type of prop `K`, without `undefined`. */
type PropType<T extends ComponentTypes, K> = NonNullable<
  AllUnionFields<Field<T, 'props'>>[K & keyof AllUnionFields<Field<T, 'props'>>]
>

/**
 * The registered props typed `boolean`. `IsBoolean` settles every prop typed without type
 * parameters; `ByConstraint` settles the rest from their constraint.
 */
type BooleanKeys<T extends ComponentTypes> = {
  [K in PropKeys<T>]-?: IsBoolean<PropType<T, K>> extends true
    ? ByConstraint<PropType<T, K>, K, never>
    : never
}[PropKeys<T>]

/**
 * `Ok` or a message object for one prop: a listed prop that is not `boolean`, or, when
 * `booleanProps` is left out, a `boolean` prop.
 */
type CheckProp<V, K, Listed extends boolean, Omitted extends boolean> = Listed extends true
  ? IsBoolean<V> extends true
    ? Ok
    : ByConstraint<V, Ok, NotBoolean<K>>
  : Omitted extends true
    ? IsBoolean<V> extends true
      ? ByConstraint<V, MissingFromBooleanProps<K>, Ok>
      : Ok
    : Ok

/**
 * Checked on the *return* type of `options()`, as `Ok` or an object naming the prop: a check on
 * the `config` parameter stays deferred in a generic component and rejects every config.
 */
type BooleanCheck<T extends ComponentTypes, B extends readonly string[]> =
  | Ok
  | {
      [K in PropKeys<T>]-?: CheckProp<
        PropType<T, K>,
        K,
        K extends B[number] ? true : false,
        B extends readonly [] ? true : false
      >
    }[PropKeys<T>]

/** `_` binds `T`, so key mismatches are reported on the offending config property. */
export function options<
  const T extends ComponentTypes,
  const P extends readonly PropKeys<T>[],
  const E extends readonly EmitKeys<T>[],
  const B extends readonly PropKeys<T>[] = [],
>(
  _: T,
  config: SetupConfig<T> & {
    props: P & Exhaustive<PropKeys<T>, P>
    emits: E & Exhaustive<EmitKeys<T>, E>
    /**
     * The props Vue casts like a declared `boolean` prop, so a bare `<X multiple />` sets `true`.
     * `props` registers names without a runtime type, which Vue does not cast: the bare attribute
     * arrives as `''`, which is falsy. An absent prop stays `undefined`, not `false`.
     *
     * Lists exactly the registered props typed `boolean`, v-model props too: casting leaves a
     * bound `true`/`false` unchanged. A prop typed by a bare type parameter counts as `boolean`
     * when its constraint is `boolean`; such a prop left out of the list is not flagged.
     *
     * `includes` puts a forgotten prop's error on this line. Its parameter is compared
     * contravariantly, so `BooleanKeys` sits on the source side, where TypeScript settles the
     * deferred check of a generic component from its constraint. Listed props that are not
     * `boolean`, and a missing list, are reported by `BooleanCheck` on the callback instead.
     */
    booleanProps?: B & { readonly includes: (searchElement: BooleanKeys<T>) => boolean }
  },
): ViaOptions<T, B> {
  return config as unknown as ViaOptions<T, B>
}

export function defineSetupComponent<const T extends ComponentTypes>(
  options_: (opts: T) => LooseSetupConfig,
): new (props: Field<T, 'props'>) => CreateComponentPublicInstanceWithMixins<
  Field<T, 'props'> & EmitsToProps<Field<T, 'emits'>>,
  Field<T, 'expose'>,
  {},
  {},
  {},
  ComponentOptionsMixin,
  ComponentOptionsMixin,
  Field<T, 'emits'>,
  // `Partial`, to match `SlotsType<Partial<...>>` below and the partial type `vSlots()`
  PublicProps & { 'v-slots'?: Partial<Field<T, 'slots'>> },
  {},
  false,
  {},
  SlotsType<Partial<Field<T, 'slots'>>>
> {
  // oxlint-disable-next-line typescript/no-unsafe-argument
  const opts = options_({} as any)
  const booleans = new Set(opts.booleanProps)
  // oxlint-disable-next-line typescript/no-unsafe-return, typescript/no-unsafe-argument
  return defineComponent(opts.setup as any, {
    // `{}` accepts any type, as a plain name does, and unlike `null` it is safe for code that
    // reads `props[key].default` (reka-ui's `useForwardProps`); `default: undefined` stops Vue
    // from turning an absent boolean prop into `false`
    props: Object.fromEntries(
      opts.props.map((key) => [
        key,
        booleans.has(key) ? { type: Boolean, default: undefined } : {},
      ]),
    ),
    emits: opts.emits as unknown as string[],
    name: opts.name,
    inheritAttrs: opts.inheritAttrs,
  }) as any
}

type ComponentSlots<T> = T extends new (...args: any) => { $slots: infer S }
  ? NonNullable<S>
  : T extends (props: any, ctx: { slots: infer S; attrs: any; emit: any }, ...args: any) => any
    ? NonNullable<S>
    : {}

/**
 * A slot whose declared type intersects several call signatures, collapsed into one that takes
 * the intersection of their props.
 *
 * `@nuxt/ui` builds `TableSlots` by intersecting a `Record` over header props with one over cell
 * props, each carrying a `string` index signature. The names those `Record`s spell out keep
 * their own props, but any other name — a column id that is no key of the row type — resolves to
 * both signatures at once, which no single function satisfies. Intersecting their props leaves
 * it writable, and its props inferrable.
 */
type MergeSlotSignatures<S> = S extends {
  (props: infer A): infer R
  (props: infer B): any
}
  ? // a slot declared with one signature matches the pattern too, inferring the same props
    // twice; rewriting it would turn `() => VNode[]` into `(props: unknown) => VNode[]`
    Same<A, B> extends true
    ? S
    : (props: A & B) => R
  : S

/** Whether `A` and `B` are the same type, wrapped in tuples so neither side distributes. */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false

export function vSlots<C>(
  component: C,
  slots: {
    [Name in keyof ComponentSlots<C>]?: MergeSlotSignatures<ComponentSlots<C>[Name]>
  },
): Partial<ComponentSlots<C>> {
  // the parameter type only relaxes *how* a slot may be written; what comes back is the target's
  // own slots, which is what its `v-slots` prop is declared as
  return slots
}

/**
 * Vue's short emit declaration (`{ change: [event: Event] }`) rewritten as the call
 * signatures `ComponentTypes['emits']` expects. Component libraries ship the short form,
 * so a wrapper forwarding their emits would otherwise have to restate every signature.
 */
export type AsEmits<E> = {
  [K in keyof E]: E[K] extends readonly any[] ? (...args: E[K]) => void : never
}

/**
 * A reusable, exhaustively checked list of the prop names of `T`.
 *
 * `defineSetupComponent` needs every prop spelled out at runtime, which is pure
 * repetition for the many wrapper components that re-declare a shared props type
 * (`FormGroupProps`, `GenericInputProps`, ...). Declare the list once here and spread
 * it into `options({ props: [...] })`; the spread keeps the literal types, so the
 * component's own exhaustiveness check still applies.
 *
 * ```ts
 * export const formGroupPropNames = propNames<FormGroupProps>()(['label', 'help'])
 * // ...
 * props: [...formGroupPropNames, 'field']
 * ```
 */
export function propNames<T>() {
  return <const P extends readonly Extract<keyof T, string>[]>(
    names: P & Exhaustive<Extract<keyof T, string>, P>,
  ): P => names
}
