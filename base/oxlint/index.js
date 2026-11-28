// @ts-check
/** @import { OxlintConfig } from 'oxlint' */

/**
 * Rules for apps that extend this layer: its `vSlots` helper, `defineSetupComponent` slots,
 * `UUniversalSelectMenu` and Nuxt UI avatars.
 * @param {string[]} [files]
 * @returns {OxlintConfig}
 */
export function nuxtLayers(files = ['**/*.tsx']) {
  return {
    overrides: [
      {
        files,
        jsPlugins: [{ name: 'nuxt-layers', specifier: import.meta.resolve('./plugin.js') }],
        rules: {
          'nuxt-layers/no-avatar-props-object': 'error',
          'nuxt-layers/no-slot-param-annotation': 'error',
          'nuxt-layers/universal-select-only': 'error',
          'nuxt-layers/v-slots-helper': 'error',
        },
      },
    ],
  }
}

export default nuxtLayers
