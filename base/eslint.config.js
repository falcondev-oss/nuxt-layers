// @ts-check
import eslintConfig from '@falcondev-oss/configs/eslint'

export default eslintConfig({
  tsconfigPath: new URL('tsconfig.json', import.meta.url).pathname,
  nuxt: true,
})
  .append({
    ignores: [
      'node_modules/',
      'dist/',
      '.nuxt/',
      '.nitro/',
      '.output/',
      '.temp/',
      '.data/',
      'pnpm-lock.yaml',
      'app/spa-loading-template.html',
    ],
  })
  .append({
    files: ['oxlint/**'],
    rules: {
      // `@returns` carries the type in JavaScript, not prose
      'jsdoc/require-returns-description': 'off',
      // AST helpers unwrap nested nodes, which reads clearer as recursion
      'unicorn/no-useless-recursion': 'off',
    },
  })
