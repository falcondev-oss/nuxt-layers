// Type test, checked by `pnpm type-check` and never run: each `@ts-expect-error` marks an error
// that `options()` must report, on the line where component authors see it.

type Equal<A, B> =
  (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false
function expectType<T extends true>(_: T) {}
function renderNothing() {
  return null
}
function setup() {
  return renderNothing
}

// booleanProps lists exactly the boolean props, in any order
export const Complete = defineSetupComponent((_: { props: { a?: boolean; b: boolean } }) =>
  options(_, { props: ['a', 'b'], booleanProps: ['b', 'a'], emits: [], setup }),
)

// a forgotten boolean prop errors on the booleanProps line
export const Incomplete = defineSetupComponent((_: { props: { a?: boolean; b?: boolean } }) =>
  options(_, {
    props: ['a', 'b'],
    // @ts-expect-error 'b' is missing
    booleanProps: ['a'],
    emits: [],
    setup,
  }),
)

// a listed prop that is not boolean errors on the callback
// @ts-expect-error 's' is not boolean
export const NotBoolean = defineSetupComponent((_: { props: { a?: boolean; s: string } }) =>
  options(_, { props: ['a', 's'], booleanProps: ['a', 's'], emits: [], setup }),
)

// a missing list errors on the callback
// @ts-expect-error booleanProps is left out
export const Omitted = defineSetupComponent((_: { props: { a?: boolean } }) =>
  options(_, { props: ['a'], emits: [], setup }),
)

// `boolean | string` and `any` are not cast, so they need no list
export const NoBooleans = defineSetupComponent(
  (_: { props: { s: string; m?: boolean | string; x?: any } }) =>
    options(_, { props: ['s', 'm', 'x'], emits: [], setup }),
)

// a generic component is checked with plain options()
export const GenericComplete = defineSetupComponent(<T,>(_: { props: { v: T; a?: boolean } }) =>
  options(_, { props: ['v', 'a'], booleanProps: ['a'], emits: [], setup }),
)

export const GenericNoBooleans = defineSetupComponent(<T extends object>(_: { props: { v: T } }) =>
  options(_, { props: ['v'], emits: [], setup }),
)

export const GenericIncomplete = defineSetupComponent(
  <T,>(_: { props: { v: T; a?: boolean; b?: boolean } }) =>
    options(_, {
      props: ['v', 'a', 'b'],
      // @ts-expect-error 'b' is missing
      booleanProps: ['a'],
      emits: [],
      setup,
    }),
)

export const GenericUnknownName = defineSetupComponent(
  // @ts-expect-error 'nope' is not a prop, so the list falls back to all props, 'v' included
  <T,>(_: { props: { v: T; a?: boolean } }) =>
    options(_, {
      props: ['v', 'a'],
      // @ts-expect-error 'nope' is not a prop
      booleanProps: ['a', 'nope'],
      emits: [],
      setup,
    }),
)

// a prop typed by a type parameter constrained to boolean counts as boolean
export const GenericBooleanParam = defineSetupComponent(
  <M extends boolean = false>(_: { props: { multiple?: M } }) =>
    options(_, {
      props: ['multiple'],
      booleanProps: ['multiple'],
      emits: [],
      setup,
    }),
)

// a generic component keeps its type parameter where it is used
export const GenericUsage = defineSetupComponent(
  <T,>(_: { props: { v: T; onPick?: (v: T) => void } }) =>
    options(_, { props: ['v', 'onPick'], emits: [], setup }),
)
export const genericUsage = (
  <GenericUsage v={1} onPick={(_value) => expectType<Equal<typeof _value, number>>(true)} />
)
