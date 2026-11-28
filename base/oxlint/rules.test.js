// @ts-check
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { RuleTester } from 'oxlint/plugins-dev'
import { describe, test } from 'vitest'

import { noAvatarPropsObjectRule } from './rules/no-avatar-props-object.js'
import { noSlotParamAnnotationRule } from './rules/no-slot-param-annotation.js'
import { universalSelectOnlyRule } from './rules/universal-select-only.js'
import { vSlotsHelperRule } from './rules/v-slots-helper.js'

RuleTester.describe = describe
RuleTester.it = test

const ruleTester = new RuleTester({
  languageOptions: { sourceType: 'module', parserOptions: { lang: 'tsx' } },
})

// An app that extends the layer: its own `AppCard` types its `v-slots` like the layer's `UField`.
const app = mkdtempSync(path.join(tmpdir(), 'nuxt-layers-oxlint-'))
mkdirSync(path.join(app, 'app/components/cards'), { recursive: true })
writeFileSync(path.join(app, 'nuxt.config.ts'), 'export default {}')
writeFileSync(path.join(app, 'app/components/cards/AppCard.tsx'), 'export default {}')
mkdirSync(path.join(app, 'app/components/form'))
writeFileSync(path.join(app, 'app/components/form/Input.tsx'), 'export default {}')
mkdirSync(path.join(app, 'app/components/(admin)/user-menu'), { recursive: true })
writeFileSync(path.join(app, 'app/components/(admin)/user-menu/index.tsx'), 'export default {}')
mkdirSync(path.join(app, 'app/components/user-profile/overlay'), { recursive: true })
writeFileSync(
  path.join(app, 'app/components/user-profile/overlay/OverlayCard.tsx'),
  'export default {}',
)
const filename = path.join(app, 'app/pages/index.tsx')

ruleTester.run('v-slots-helper', vSlotsHelperRule, {
  valid: [
    { filename, code: '<UField v-slots={{ default: () => [] }} />' },
    { filename, code: '<AppCard v-slots={{ default: () => [] }} />' },
    { filename, code: '<UserMenu v-slots={{ default: () => [] }} />' },
    { filename, code: '<UModal v-slots={vSlots(UModal, { body: () => [] })} />' },
    { filename, code: "<UTable v-slots={{ 'name-cell': () => [] }} />" },
    { filename, code: '<div v-slots={{ default: () => [] }} />' },
  ],
  invalid: [
    {
      filename,
      code: '<UField v-slots={vSlots(UField, { default: () => [] })} />',
      output: '<UField v-slots={{ default: () => [] }} />',
      errors: [{ messageId: 'needlessHelper' }],
    },
    {
      filename,
      code: '<AppCard v-slots={vSlots(AppCard, { default: () => [] })} />',
      output: '<AppCard v-slots={{ default: () => [] }} />',
      errors: [{ messageId: 'needlessHelper' }],
    },
    {
      filename,
      code: '<UModal v-slots={{ body: () => [] }} />',
      output: null,
      errors: [
        {
          messageId: 'missingHelper',
          suggestions: [
            {
              messageId: 'wrapInVSlots',
              output: '<UModal v-slots={vSlots(UModal, { body: () => [] })} />',
            },
          ],
        },
      ],
    },
    {
      filename,
      code: '<UModal v-slots={vSlots(UPopover, { body: () => [] })} />',
      output: '<UModal v-slots={vSlots(UModal, { body: () => [] })} />',
      errors: [{ messageId: 'wrongComponent' }],
    },
  ],
})

ruleTester.run('no-slot-param-annotation', noSlotParamAnnotationRule, {
  valid: [
    { filename, code: '<UField vSlots={{ default: (props) => [] }} />' },
    { filename, code: '<UTable vSlots={{ cell: (props: { row: Row }) => [] }} />' },
  ],
  invalid: [
    {
      filename,
      code: '<AppCard vSlots={{ default: (props: { id: string }) => [] }} />',
      output: '<AppCard vSlots={{ default: (props) => [] }} />',
      errors: [{ messageId: 'annotatedSlotParam' }],
    },
    {
      filename,
      code: '<FormInput v-slots={{ default: (props: { id: string }) => [] }} />',
      output: '<FormInput v-slots={{ default: (props) => [] }} />',
      errors: [{ messageId: 'annotatedSlotParam' }],
    },
    {
      filename,
      code: '<UserProfileOverlayCard v-slots={{ default: (props: { id: string }) => [] }} />',
      output: '<UserProfileOverlayCard v-slots={{ default: (props) => [] }} />',
      errors: [{ messageId: 'annotatedSlotParam' }],
    },
  ],
})

ruleTester.run('universal-select-only', universalSelectOnlyRule, {
  valid: ['<UUniversalSelectMenu items={[]} />', '<UInput />'],
  invalid: [
    '<USelect items={[]} />',
    '<USelectMenu items={[]} />',
    '<UInputMenu items={[]} />',
    '<UDropdownMenu items={[]} />',
    '<select />',
  ].map((code) => ({ code, errors: [{ messageId: 'otherSelect' }] })),
})

ruleTester.run('no-avatar-props-object', noAvatarPropsObjectRule, {
  valid: [
    '<UButton v-slots={{ leading: () => <UAvatar src={user.image} /> }} />',
    "const user = { avatar: '/photo.png' }",
    "const response = { avatar: { url: '/photo.png', width: 128 } }",
  ],
  invalid: [
    { code: "<UButton avatar={{ src: '/a.png' }} />", errors: 1 },
    { code: "const items = [{ label: 'Jane', avatar: { src: '/a.png' } }]", errors: 1 },
    { code: "const items = [{ 'label': 'Jane', avatar: { src: '/a.png' } }]", errors: 1 },
  ],
})
