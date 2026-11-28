// @ts-check
import { definePlugin } from '@oxlint/plugins'

import { noAvatarPropsObjectRule } from './rules/no-avatar-props-object.js'
import { noSlotParamAnnotationRule } from './rules/no-slot-param-annotation.js'
import { universalSelectOnlyRule } from './rules/universal-select-only.js'
import { vSlotsHelperRule } from './rules/v-slots-helper.js'

export default definePlugin({
  meta: { name: 'nuxt-layers' },
  rules: {
    'no-avatar-props-object': noAvatarPropsObjectRule,
    'no-slot-param-annotation': noSlotParamAnnotationRule,
    'universal-select-only': universalSelectOnlyRule,
    'v-slots-helper': vSlotsHelperRule,
  },
})
