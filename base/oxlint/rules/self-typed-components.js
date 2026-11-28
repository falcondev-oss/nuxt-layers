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
 * Names of the `.tsx` components in a directory tree: the file name, which the layer uses
 * (`pathPrefix: false`), and the name Nuxt gives by default, prefixed with the directories
 * (`form/Input.tsx` is `FormInput`).
 * @param {string} dir
 * @returns {ReadonlySet<string>}
 */
function componentNames(dir) {
  if (!existsSync(dir)) return new Set()
  return new Set(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => path.extname(entry.name) === '.tsx')
      .flatMap((entry) => {
        const name = path.basename(entry.name, '.tsx')
        const prefix = path
          .relative(dir, entry.parentPath)
          .split(path.sep)
          .filter(Boolean)
          .map((segment) => segment[0]?.toUpperCase() + segment.slice(1))
          .join('')
        return name.startsWith(prefix) ? [name] : [name, prefix + name]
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
