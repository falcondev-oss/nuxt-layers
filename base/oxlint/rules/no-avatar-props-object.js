// @ts-check
import { defineRule } from '@oxlint/plugins'

export const noAvatarPropsObjectRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow the `avatar` object prop of `@nuxt/ui` components; render `<UAvatar user={...} />` in a slot instead.',
    },
    messages: {
      avatarProp:
        "Do not build an avatar props object. Render `<UAvatar user={...} />` in the component's slot instead (`leading` on UButton/UInput, `indicator` on UTimeline, `item-leading` on USelect/USelectMenu).",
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
        if (name === 'avatar') context.report({ node: key, messageId: 'avatarProp' })
      },
    }
  },
})
