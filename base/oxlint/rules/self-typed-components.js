// @ts-check
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** The `v-slots` prop: Vue's JSX plugin reads both spellings. */
export const V_SLOTS = new Set(['v-slots', 'vSlots'])

const NUXT_CONFIGS = ['nuxt.config.ts', 'nuxt.config.js', 'nuxt.config.mjs']
const layerComponents = componentNames(
  fileURLToPath(new URL('../../app/components', import.meta.url)),
)

/** @type {Map<string, ReadonlySet<string>>} */
const appComponentsByRoot = new Map()

/**
 * Words of a file or directory name, split like Nuxt does: `user-profile` and `UserProfile` are
 * both `user`, `profile`.
 * @param {string} name
 * @returns {string[]}
 */
function words(name) {
  return name.split(/[-_.\s]+|(?<=[a-z\d])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/u).filter(Boolean)
}

/**
 * The name Nuxt gives a component by default: the directory words, minus those that the file name
 * already starts with, then the file name (`form/Input` is `FormInput`, `overlay/modal/ModalActions`
 * is `OverlayModalActions`).
 * @param {string[]} dirs
 * @param {string} name
 * @returns {string}
 */
function prefixedName(dirs, name) {
  const fileWords = words(name).map((word) => word.toLowerCase())
  let keep = dirs.length
  for (let index = dirs.length - 1; index >= 0; index--) {
    const suffix = dirs
      .slice(index)
      .flatMap(words)
      .map((word) => word.toLowerCase())
    if (suffix.every((word, position) => fileWords[position] === word)) keep = index
  }
  return [...dirs.slice(0, keep).flatMap(words), ...words(name)]
    .map((word) => (word[0]?.toUpperCase() ?? '') + word.slice(1))
    .join('')
}

/**
 * Names of the `.tsx` components in a directory tree: the file name, which the layer uses
 * (`pathPrefix: false`), and the name Nuxt gives by default. Grouping folders like `(admin)` add
 * nothing to the name.
 * @param {string} dir
 * @returns {ReadonlySet<string>}
 */
function componentNames(dir) {
  if (!existsSync(dir)) return new Set()
  return new Set(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => path.extname(entry.name) === '.tsx')
      .flatMap((entry) => {
        const dirs = path
          .relative(dir, entry.parentPath)
          .split(path.sep)
          .filter((segment) => segment !== '' && !/^\(.*\)$/u.test(segment))
        const name = path.basename(entry.name, '.tsx')
        // `form/index.tsx` is `Form`
        if (name.toLowerCase() === 'index') return [dirs.at(-1) ?? name, prefixedName(dirs, '')]
        return [name, prefixedName(dirs, name)]
      }),
  )
}

/**
 * The `app/components` of the Nuxt app that contains `filename`: the nearest directory with a
 * `nuxt.config`.
 * @param {string} filename
 * @returns {ReadonlySet<string>}
 */
function appComponents(filename) {
  let root = path.dirname(filename)
  while (NUXT_CONFIGS.every((config) => !existsSync(path.join(root, config)))) {
    const parent = path.dirname(root)
    if (parent === root) return new Set()
    root = parent
  }
  let components = appComponentsByRoot.get(root)
  if (!components) {
    components = componentNames(path.join(root, 'app/components'))
    appComponentsByRoot.set(root, components)
  }
  return components
}

/**
 * Components written with `defineSetupComponent`, in the layer and in the app that lints
 * `filename`, whose `v-slots` prop is typed against their own slots. Nuxt UI's `.vue` components
 * only accept a loose `v-slots`.
 * @param {string} name
 * @param {string} filename
 * @returns {boolean}
 */
export function isSelfTypedComponent(name, filename) {
  return layerComponents.has(name) || appComponents(filename).has(name)
}
