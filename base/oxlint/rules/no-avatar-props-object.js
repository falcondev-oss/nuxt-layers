// @ts-check
import { defineRule } from '@oxlint/plugins'

export const noAvatarPropsObjectRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow the `avatar` props object of `@nuxt/ui` components and items; render `<UAvatar />` in a slot instead.',
    },
    messages: {
      avatarProp:
        "Do not build an avatar props object. Render `<UAvatar src={...} alt={...} />` in the component's slot instead (`leading` on UButton/UInput, `indicator` on UTimeline, `item-leading` on USelect/USelectMenu).",
    },
  },
  createOnce(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type === 'JSXIdentifier' && node.name.name === 'avatar') {
          context.report({ node, messageId: 'avatarProp' })
        }
      },
      Property(node) {
        if (node.type !== 'Property' || node.computed || node.parent.type !== 'ObjectExpression')
          return
        const { key } = node
        const name =
          key.type === 'Identifier' ? key.name : key.type === 'Literal' ? key.value : undefined
        if (name !== 'avatar' || node.value.type !== 'ObjectExpression') return
        // Nuxt UI menu, select and navigation items carry a `label`; other data has no Nuxt UI shape
        const isItem = node.parent.properties.some(
          (property) =>
            property.type === 'Property' &&
            !property.computed &&
            (property.key.type === 'Identifier'
              ? property.key.name === 'label'
              : property.key.type === 'Literal' && property.key.value === 'label'),
        )
        if (isItem) context.report({ node: key, messageId: 'avatarProp' })
      },
    }
  },
})
