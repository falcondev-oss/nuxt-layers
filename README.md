# @falcondev-oss/nuxt-layers

## Layers

- `base`: lots of helpers, components and plugins

## Usage

```sh
pnpm i @falcondev-oss/nuxt-layers-base
```

```ts
export default defineNuxtConfig({
  extends: ['@falcondev-oss/nuxt-layers-base'],
})
```

## Oxlint rules

`@falcondev-oss/nuxt-layers-base/oxlint` checks the layer's conventions in TSX: `vSlots()` and `defineSetupComponent` slots, `UUniversalSelectMenu` instead of other selects, and avatars rendered in slots. Use it next to `@falcondev-oss/configs/oxlint`:

```ts
// oxlint.config.ts
import base, { vue } from '@falcondev-oss/configs/oxlint'
import nuxtLayers from '@falcondev-oss/nuxt-layers-base/oxlint'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [base, vue(), nuxtLayers()],
  env: base.env,
})
```

In a monorepo, pass the files of the app that extends the layer: `nuxtLayers(['apps/web/**/*.tsx'])`.
