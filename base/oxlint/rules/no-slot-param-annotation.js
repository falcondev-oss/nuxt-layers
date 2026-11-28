// @ts-check
import { defineRule } from '@oxlint/plugins'

/** @import { ESTree } from '@oxlint/plugins' */
import { isSelfTypedComponent, V_SLOTS } from './self-typed-components.js'

export const noSlotParamAnnotationRule = defineRule({
  meta: {
    type: 'problem',
    fixable: 'code',
    docs: {
      description:
        'Disallow annotating a slot callback parameter of a component that types its own slots.',
    },
    messages: {
      annotatedSlotParam:
        'Delete this annotation and let `{{component}}` type the parameter. `{{component}}` declares its own slot signature, and for a generic component that signature is inferred jointly with the props, so a hand-written type either restates what the compiler already knows or pins the generic to the wrong type and reports the error somewhere else. When the child needs a different shape, cast at the spread instead.',
    },
  },
  createOnce(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || !V_SLOTS.has(node.name.name)) return
        if (node.value?.type !== 'JSXExpressionContainer') return
        if (node.value.expression.type !== 'ObjectExpression') return

        const element = node.parent
        if (element.type !== 'JSXOpeningElement') return
        if (element.name.type !== 'JSXIdentifier') return
        // Anything else is only as typed as the `vSlots()` helper made it, and for `UTable` and
        // friends the bare object is unchecked, so there the annotation is the only type there is.
        if (!isSelfTypedComponent(element.name.name, context.filename)) return

        for (const property of node.value.expression.properties) {
          if (property.type !== 'Property') continue
          const callback = property.value
          if (callback.type !== 'ArrowFunctionExpression' && callback.type !== 'FunctionExpression')
            continue

          for (const parameter of callback.params) {
            const annotation = parameterAnnotation(parameter)
            if (!annotation) continue

            context.report({
              node: annotation,
              messageId: 'annotatedSlotParam',
              data: { component: element.name.name },
              fix: (fixer) => fixer.remove(annotation),
            })
          }
        }
      },
    }
  },
})

/**
 * @param {ESTree.ParamPattern} parameter
 * @returns {ESTree.TSTypeAnnotation | null | undefined}
 */
function parameterAnnotation(parameter) {
  if (parameter.type === 'TSParameterProperty') return parameterAnnotation(parameter.parameter)
  if (parameter.type === 'RestElement')
    return parameter.typeAnnotation ?? parameterAnnotation(parameter.argument)
  if (parameter.type === 'AssignmentPattern')
    return parameter.typeAnnotation ?? parameter.left.typeAnnotation
  return parameter.typeAnnotation
}
