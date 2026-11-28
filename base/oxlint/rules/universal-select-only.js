// @ts-check
import { defineRule } from '@oxlint/plugins'

const OTHER_SELECTS = new Set(['USelect', 'USelectMenu', 'UInputMenu', 'UDropdownMenu', 'select'])

export const universalSelectOnlyRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Every select and dropdown is the layer’s `UUniversalSelectMenu`.',
    },
    messages: {
      otherSelect:
        'Use `UUniversalSelectMenu` instead of `{{name}}`. Items with `onClick` are actions, and its `default` slot replaces the trigger, e.g. with a button for a dropdown.',
    },
  },
  createOnce(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier' || !OTHER_SELECTS.has(node.name.name)) return
        context.report({ node, messageId: 'otherSelect', data: { name: node.name.name } })
      },
    }
  },
})
