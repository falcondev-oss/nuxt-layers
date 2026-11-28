// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */
import { isSelfTypedComponent, V_SLOTS } from './self-typed-components.js'

// Catch-all slot signatures intersect named slots into impossible callbacks.
const UNSATISFIABLE_SLOT_COMPONENTS = new Set(['UTable', 'UPricingTable'])

export const vSlotsHelperRule = defineRule({
  meta: {
    type: 'problem',
    fixable: 'code',
    // the `vSlots` wrap is only a suggestion: a generic component needs a type argument the rule
    // cannot know, and `vSlots(USelectMenu, ...)` without it fails the type check
    hasSuggestions: true,
    docs: {
      description:
        'Require the `vSlots(Component, {...})` helper for components with a loosely typed `v-slots` prop, and forbid it for those that type their own.',
    },
    messages: {
      missingHelper:
        'Wrap this in `vSlots({{component}}, {...})`. `{{component}}` does not type its own `v-slots` prop, so a bare object is unchecked: misspelled slot names and wrong slot-prop types both pass. For a generic component, instantiate it: `vSlots({{component}}<Item>, {...})`.',
      wrapInVSlots: 'Wrap the slots in `vSlots({{component}}, {...})`.',
      needlessHelper:
        '`{{component}}` is a `defineSetupComponent` and types its own `v-slots` prop. Pass the object directly.',
      wrongComponent:
        'This `vSlots` call is checked against `{{argument}}`, but the prop is passed to `{{component}}`. Pass `{{component}}` as the first argument.',
    },
  },
  createOnce(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || !V_SLOTS.has(node.name.name)) return
        if (node.value?.type !== 'JSXExpressionContainer') return

        const { expression } = node.value
        if (expression.type === 'JSXEmptyExpression') return

        const element = node.parent
        if (element.type !== 'JSXOpeningElement') return
        if (element.name.type === 'JSXIdentifier' && /^[a-z]/.test(element.name.name)) return
        if (
          element.name.type === 'JSXIdentifier' &&
          UNSATISFIABLE_SLOT_COMPONENTS.has(element.name.name)
        )
          return

        const component = context.sourceCode.getText(element.name)

        if (
          element.name.type === 'JSXIdentifier' &&
          isSelfTypedComponent(element.name.name, context.filename)
        ) {
          const slots = isVSlotsCall(expression) ? expression.arguments[1] : undefined
          if (slots && slots.type !== 'SpreadElement')
            context.report({
              node: expression,
              messageId: 'needlessHelper',
              data: { component },
              fix: (fixer) => fixer.replaceText(expression, context.sourceCode.getText(slots)),
            })
          return
        }

        if (!isVSlotsCall(expression)) {
          context.report({
            node: expression,
            messageId: 'missingHelper',
            data: { component },
            suggest: [
              {
                messageId: 'wrapInVSlots',
                data: { component },
                fix: (fixer) =>
                  fixer.replaceText(
                    expression,
                    `vSlots(${component}, ${context.sourceCode.getText(expression)})`,
                  ),
              },
            ],
          })
          return
        }

        const [firstArgument] = expression.arguments
        if (firstArgument === undefined || firstArgument.type === 'SpreadElement') return

        const componentArg =
          firstArgument.type === 'TSInstantiationExpression'
            ? firstArgument.expression
            : firstArgument
        const argument = context.sourceCode.getText(componentArg)
        if (argument !== component) {
          context.report({
            node: componentArg,
            messageId: 'wrongComponent',
            data: { argument, component },
            fix: (fixer) => fixer.replaceText(componentArg, component),
          })
        }
      },
    }
  },
})

/**
 * @param {ESTree.Expression} expression
 * @returns {expression is ESTree.CallExpression}
 */
function isVSlotsCall(expression) {
  return (
    expression.type === 'CallExpression' &&
    expression.callee.type === 'Identifier' &&
    expression.callee.name === 'vSlots'
  )
}
