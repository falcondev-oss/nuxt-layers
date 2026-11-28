// @ts-check
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const NUXT_CONFIGS = ['nuxt.config.ts', 'nuxt.config.js', 'nuxt.config.mjs']
const layerComponents = componentNames(
  fileURLToPath(new URL('../../app/components', import.meta.url)),
)

/** @type {Map<string, ReadonlySet<string>>} */
const appComponentsByDir = new Map()

/**
 * Names of the `.tsx` components in a directory tree.
 * @param {string} dir
 * @returns {ReadonlySet<string>}
 */
function componentNames(dir) {
  if (!existsSync(dir)) return new Set()
  return new Set(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => path.extname(entry.name) === '.tsx')
      .map((entry) => path.basename(entry.name, '.tsx')),
  )
}

/**
 * The `app/components` of the Nuxt app that contains `filename`: the nearest directory with a
 * `nuxt.config`.
 * @param {string} filename
 * @returns {ReadonlySet<string>}
 */
function appComponents(filename) {
  const visited = []
  let dir = path.dirname(filename)
  for (;;) {
    const cached = appComponentsByDir.get(dir)
    if (cached) return remember(visited, cached)
    visited.push(dir)
    if (NUXT_CONFIGS.some((config) => existsSync(path.join(dir, config)))) {
      return remember(visited, componentNames(path.join(dir, 'app/components')))
    }
    const parent = path.dirname(dir)
    if (parent === dir) return remember(visited, new Set())
    dir = parent
  }
}

/**
 * @param {string[]} dirs
 * @param {ReadonlySet<string>} components
 * @returns {ReadonlySet<string>}
 */
function remember(dirs, components) {
  for (const dir of dirs) appComponentsByDir.set(dir, components)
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
